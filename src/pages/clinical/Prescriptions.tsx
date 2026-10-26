
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, ClipboardList } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import FormDialog from "@/components/common/FormDialog";
import FormField from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";

import { END_OPTIONS } from "@/constants/clinicalOptions";
import {
  FORM_GRID_CLASS,
  FORM_SCROLL_CLASS,
  SELECT_CLASS,
} from "@/constants/formStyles";

import {
  prescriptionSchema,
  type PrescriptionFormInput,
  type PrescriptionFormValues,
} from "@/lib/validations/prescription";

import {
  addPrescription,
  getPatients,
  getPrescriptions,
} from "@/lib/clinicalRecords";

import type { PatientRecord } from "@/types/patient";
import type { PrescriptionRecord } from "@/types/prescription";

const columns: Column<PrescriptionRecord>[] = [
  {
    key: "date",
    label: "Date",
  },
  {
    key: "patientNameOrCode",
    label: "Patient",
    render: (row) => (
      <div className="space-y-1">
        <p className="font-semibold">{row.patientNameOrCode}</p>
        <p className="text-xs text-muted-foreground">{row.uhid}</p>
      </div>
    ),
  },
  {
    key: "prescribingDoctor",
    label: "Prescribing Doctor",
  },
  {
    key: "endName",
    label: "Essential Narcotic Drug",
  },
  {
    key: "dose",
    label: "Dose",
  },
  {
    key: "frequency",
    label: "Frequency",
  },
  {
    key: "durationDays",
    label: "Duration (days)",
  },
  {
    key: "quantityPrescribed",
    label: "Quantity",
  },
];

const emptyForm: PrescriptionFormInput = {
  date: new Date().toISOString().slice(0, 10),
  uhid: "",
  patientNameOrCode: "",
  prescribingDoctor: "",
  endName: "",
  dose: "",
  frequency: "",
  durationDays: "",
  quantityPrescribed: "",
};

export default function Prescriptions() {
  const [patients, setPatients] = useState<PatientRecord[]>(() =>
    getPatients(),
  );

  const [prescriptions, setPrescriptions] = useState<
    PrescriptionRecord[]
  >(() => getPrescriptions());

  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [saveError, setSaveError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
 } = useForm<PrescriptionFormInput, unknown, PrescriptionFormValues>({
  resolver: zodResolver(prescriptionSchema),
  defaultValues: emptyForm,
});

  const selectedUhid = watch("uhid");

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.uhid === selectedUhid),
    [patients, selectedUhid],
  );

  const filteredPatients = useMemo(() => {
    const query = patientSearch.trim().toLowerCase();

    if (!query) return patients;

    return patients.filter((patient) =>
      [
        patient.uhid,
        patient.patientNameOrCode,
        patient.wardUnit,
        patient.diagnosis,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [patients, patientSearch]);

  const filteredPrescriptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return prescriptions;

    return prescriptions.filter((prescription) =>
      [
        prescription.uhid,
        prescription.patientNameOrCode,
        prescription.prescribingDoctor,
        prescription.endName,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [prescriptions, search]);

  const openNewPrescription = () => {
    setPatients(getPatients());
    setPatientSearch("");
    setSaveError("");

    reset({
      ...emptyForm,
      date: new Date().toISOString().slice(0, 10),
    });

    setDialogOpen(true);
  };

  const closeDialog = () => {
    reset(emptyForm);
    setPatientSearch("");
    setSaveError("");
    setDialogOpen(false);
  };

  const onSubmit = async (data: PrescriptionFormValues) => {
    setSaveError("");

    // Re-read shared records so we don't rely only on the initial page state.
    const currentPatients = getPatients();
    setPatients(currentPatients);

    const patient = currentPatients.find(
      (item) => item.uhid === data.uhid,
    );

    if (!patient) {
      setSaveError("Please select a registered patient.");
      return;
    }

    const quantity = Number(data.quantityPrescribed);
    const duration = Number(data.durationDays);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setSaveError("Quantity prescribed must be greater than zero.");
      return;
    }

    if (!Number.isFinite(duration) || duration <= 0) {
      setSaveError("Duration must be at least one day.");
      return;
    }

    try {
      const record: PrescriptionRecord = {
        id: `RX-${Date.now()}`,
        date: data.date,
        uhid: patient.uhid,
        patientNameOrCode: patient.patientNameOrCode,
        prescribingDoctor: data.prescribingDoctor.trim(),
        endName: data.endName,
        dose: data.dose.trim(),
        frequency: data.frequency.trim(),
        durationDays: duration,
        quantityPrescribed: quantity,
      };

      addPrescription(record);
      setPrescriptions(getPrescriptions());
      closeDialog();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save the prescription.",
      );
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Prescriptions"
        subtitle="Create and manage prescriptions for Essential Narcotic Drugs (END)."
        actionLabel="New Prescription"
        actionIcon={<Plus className="h-4 w-4" />}
        onAction={openNewPrescription}
      />

     
      <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
        <div className="rounded-lg bg-primary/10 p-3 text-primary">
          <ClipboardList className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">
            Total Prescriptions
          </p>
          <p className="text-2xl font-bold tabular-nums">
            {prescriptions.length}
          </p>
        </div>
      </div>


      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          aria-label="Search prescriptions"
          placeholder="Search UHID, patient, doctor, drug..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
        <DataTable
          columns={columns}
          rows={filteredPrescriptions}
          getRowId={(row) => row.id}
          emptyMessage="No prescriptions found."
        />
      </div>

      <FormDialog
        open={dialogOpen}
        title="New Prescription"
        onClose={closeDialog}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Save Prescription"
        loading={isSubmitting}
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className={FORM_SCROLL_CLASS}
        >
          <div className={FORM_GRID_CLASS}>
            <FormField label="Date" error={errors.date?.message}>
              <Input type="date" {...register("date")} />
            </FormField>

            <FormField
              label="Prescribing Doctor"
              error={errors.prescribingDoctor?.message}
            >
              <Input
                placeholder="e.g. Dr. A. Sharma"
                {...register("prescribingDoctor")}
              />
            </FormField>
          </div>

          <FormField
            label="Search Registered Patient"
            error={errors.uhid?.message}
          >
            <Input
              placeholder="Search by UHID, name/code, or ward..."
              value={patientSearch}
              onChange={(event) => setPatientSearch(event.target.value)}
              disabled={patients.length === 0}
            />

            <select
              className={SELECT_CLASS}
              value={selectedUhid}
              {...register("uhid")}
              onChange={(event) => {
                const uhid = event.target.value;
                const patient = patients.find((item) => item.uhid === uhid);

                setValue("uhid", uhid, { shouldValidate: true });
                setValue(
                  "patientNameOrCode",
                  patient?.patientNameOrCode ?? "",
                  { shouldValidate: true },
                );
              }}
            >
              <option value="">Select patient</option>

              {filteredPatients.map((patient) => (
                <option key={patient.id} value={patient.uhid}>
                  {patient.uhid} — {patient.patientNameOrCode} —{" "}
                  {patient.wardUnit}
                </option>
              ))}
            </select>
          </FormField>

          {selectedPatient && (
            <div className="space-y-1 rounded-xl border bg-muted/30 p-4 text-sm">
              <p className="font-semibold">
                {selectedPatient.patientNameOrCode}
              </p>
              <p>UHID: {selectedPatient.uhid}</p>
              <p>
                Age: {selectedPatient.age} · Gender: {selectedPatient.gender}
              </p>
              <p>Ward / Unit: {selectedPatient.wardUnit}</p>
              <p>Diagnosis: {selectedPatient.diagnosis}</p>
            </div>
          )}

          <input type="hidden" {...register("patientNameOrCode")} />

          <FormField
            label="Essential Narcotic Drug (END)"
            error={errors.endName?.message}
          >
            <select className={SELECT_CLASS} {...register("endName")}>
              <option value="">Select drug</option>
              {END_OPTIONS.map((drug) => (
                <option key={drug} value={drug}>
                  {drug}
                </option>
              ))}
            </select>
          </FormField>

          <div className={FORM_GRID_CLASS}>
            <FormField label="Dose" error={errors.dose?.message}>
              <Input
                placeholder="e.g. 10 mg"
                {...register("dose")}
              />
            </FormField>

            <FormField label="Frequency" error={errors.frequency?.message}>
              <Input
                placeholder="e.g. Every 6 hours"
                {...register("frequency")}
              />
            </FormField>
          </div>

          <div className={FORM_GRID_CLASS}>
            <FormField
              label="Duration (days)"
              error={errors.durationDays?.message}
            >
              <Input
                type="number"
                min="1"
                placeholder="e.g. 5"
                {...register("durationDays")}
              />
            </FormField>

            <FormField
              label="Quantity Prescribed"
              error={errors.quantityPrescribed?.message}
            >
              <Input
                type="number"
                min="1"
                placeholder="Units"
                {...register("quantityPrescribed")}
              />
            </FormField>
          </div>

          {patients.length === 0 && (
            <p className="text-sm text-destructive" role="alert">
              No patients are registered. Register a patient first.
            </p>
          )}

          {saveError && (
            <p className="text-sm text-destructive" role="alert">
              {saveError}
            </p>
          )}
        </form>
      </FormDialog>
    </section>
  );
}
