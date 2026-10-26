
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ClipboardCheck,
  PackageCheck,
  Plus,
  Search,
} from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import FormDialog from "@/components/common/FormDialog";
import FormField from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";

import {
  FORM_GRID_CLASS,
  FORM_SCROLL_CLASS,
  SELECT_CLASS,
} from "@/constants/formStyles";

import {
  dispensingSchema,
  type DispensingFormInput,
  type DispensingFormValues,
} from "@/lib/validations/dispensing";

import {
  addDispensingRecord,
  getDispensingRecords,
  getPatients,
  getPrescriptions,
} from "@/lib/clinicalRecords";

import type { PatientRecord } from "@/types/patient";
import type { PrescriptionRecord } from "@/types/prescription";
import type { DispensingRecord } from "@/types/dispensing";

const columns: Column<DispensingRecord>[] = [
  { key: "date", label: "Date" },
  {
    key: "uhid",
    label: "UHID",
    render: (row) => (
      <span className="font-semibold text-primary">{row.uhid}</span>
    ),
  },
  { key: "patientNameOrCode", label: "Patient" },
  { key: "wardUnit", label: "Ward / Unit" },
  { key: "endName", label: "END" },
  { key: "quantityIssued", label: "Qty Issued" },
  { key: "departmentStockBefore", label: "Stock Before" },
  { key: "departmentStockAfter", label: "Stock After" },
];

const emptyForm: DispensingFormInput = {
  date: new Date().toISOString().slice(0, 10),
  prescriptionId: "",
  quantityIssued: "",
  departmentStockBefore: "",
  administeredBy: "",
  remarks: "",
};

export default function Dispensing() {
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>(
    () => getPrescriptions(),
  );
  const [patients, setPatients] = useState<PatientRecord[]>(() =>
    getPatients(),
  );
  const [records, setRecords] = useState<DispensingRecord[]>(() =>
    getDispensingRecords(),
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [prescriptionSearch, setPrescriptionSearch] = useState("");
  const [saveError, setSaveError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
 } = useForm<DispensingFormInput, unknown, DispensingFormValues>({
  resolver: zodResolver(dispensingSchema),
  defaultValues: emptyForm,
});

  const selectedPrescriptionId = watch("prescriptionId");
  const quantityIssued = Number(watch("quantityIssued") || 0);
  const stockBefore = Number(watch("departmentStockBefore") || 0);

  const selectedPrescription = useMemo(
    () =>
      prescriptions.find(
        (prescription) => prescription.id === selectedPrescriptionId,
      ),
    [prescriptions, selectedPrescriptionId],
  );

  const selectedPatient = useMemo(
    () =>
      selectedPrescription
        ? patients.find(
            (patient) => patient.uhid === selectedPrescription.uhid,
          )
        : undefined,
    [patients, selectedPrescription],
  );

  const filteredPrescriptions = useMemo(() => {
    const query = prescriptionSearch.trim().toLowerCase();

    if (!query) return prescriptions;

    return prescriptions.filter((prescription) =>
      [
        prescription.id,
        prescription.uhid,
        prescription.patientNameOrCode,
        prescription.prescribingDoctor,
        prescription.endName,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [prescriptions, prescriptionSearch]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return records;

    return records.filter((record) =>
      [
        record.id,
        record.uhid,
        record.patientNameOrCode,
        record.endName,
        record.wardUnit,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [records, search]);

  const stockAfter =
    Number.isFinite(stockBefore) &&
    Number.isFinite(quantityIssued) &&
    quantityIssued >= 0 &&
    stockBefore >= quantityIssued
      ? stockBefore - quantityIssued
      : null;

  const openNewRecord = () => {
    setPatients(getPatients());
    setPrescriptions(getPrescriptions());
    setRecords(getDispensingRecords());
    setPrescriptionSearch("");
    setSaveError("");

    reset({
      ...emptyForm,
      date: new Date().toISOString().slice(0, 10),
    });

    setDialogOpen(true);
  };

  const closeDialog = () => {
    reset(emptyForm);
    setPrescriptionSearch("");
    setSaveError("");
    setDialogOpen(false);
  };

  const onSubmit = async (data: DispensingFormValues) => {
    setSaveError("");

    const currentPrescriptions = getPrescriptions();
    const currentPatients = getPatients();

    const prescription = currentPrescriptions.find(
      (item) => item.id === data.prescriptionId,
    );

    if (!prescription) {
      setSaveError("Please select a valid prescription.");
      return;
    }

    const patient = currentPatients.find(
      (item) => item.uhid === prescription.uhid,
    );

    if (!patient) {
      setSaveError(
        "The patient linked to this prescription was not found.",
      );
      return;
    }

    const issued = Number(data.quantityIssued);
    const before = Number(data.departmentStockBefore);

    if (!Number.isFinite(issued) || issued <= 0) {
      setSaveError("Quantity issued must be greater than zero.");
      return;
    }

    if (!Number.isFinite(before) || before < issued) {
      setSaveError("Stock before issue must be at least the quantity issued.");
      return;
    }

    // Avoid treating repeated clicks as separate identical submissions.
    const recordId = `DSP-${Date.now()}`;

    try {
      const record: DispensingRecord = {
        id: recordId,
        prescriptionId: prescription.id,
        date: data.date,
        uhid: patient.uhid,
        patientNameOrCode: patient.patientNameOrCode,
        wardUnit: patient.wardUnit,
        diagnosis: patient.diagnosis,
        prescribingDoctor: prescription.prescribingDoctor,
        endName: prescription.endName,
        dose: prescription.dose,
        frequency: prescription.frequency,
        quantityIssued: issued,
        departmentStockBefore: before,
        departmentStockAfter: before - issued,
        administeredBy: data.administeredBy.trim(),
        remarks: data.remarks.trim(),
      };

      addDispensingRecord(record);
      setRecords(getDispensingRecords());
      closeDialog();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save the dispensing record.",
      );
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Patient-wise Dispensing"
        subtitle="Record actual dispensing against an existing END prescription."
        actionLabel="New Dispensing Record"
        actionIcon={<Plus className="h-4 w-4" />}
        onAction={openNewRecord}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Dispensing Records
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {records.length}
            </p>
          </div>
        </div>

        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-emerald-500/10 p-3 text-emerald-600">
            <PackageCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Available Prescriptions
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {prescriptions.length}
            </p>
          </div>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          aria-label="Search dispensing records"
          placeholder="Search UHID, patient, drug..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
        <DataTable
          columns={columns}
          rows={filteredRecords}
          getRowId={(row) => row.id}
          emptyMessage="No dispensing records found."
        />
      </div>

      <FormDialog
        open={dialogOpen}
        title="New Dispensing Record"
        onClose={closeDialog}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Save Dispensing Record"
        loading={isSubmitting}
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className={FORM_SCROLL_CLASS}
        >
          <div className={FORM_GRID_CLASS}>
            <FormField label="Dispensing Date" error={errors.date?.message}>
              <Input type="date" {...register("date")} />
            </FormField>

            <FormField
              label="Search Prescription"
              error={errors.prescriptionId?.message}
            >
              <Input
                placeholder="Search ID, UHID, patient, doctor, drug..."
                value={prescriptionSearch}
                onChange={(event) =>
                  setPrescriptionSearch(event.target.value)
                }
                disabled={prescriptions.length === 0}
              />
            </FormField>
          </div>

          <FormField
            label="Prescription Lookup"
            error={errors.prescriptionId?.message}
          >
            <select
              className={SELECT_CLASS}
              {...register("prescriptionId", {
                onChange: (event) => {
                  const prescription = prescriptions.find(
                    (item) => item.id === event.target.value,
                  );

                  if (prescription) {
                    setValue("departmentStockBefore", "");
                    setValue("quantityIssued", "");
                  }
                },
              })}
            >
              <option value="">Select prescription</option>

              {filteredPrescriptions.map((prescription) => (
                <option key={prescription.id} value={prescription.id}>
                  {prescription.id} — {prescription.uhid} —{" "}
                  {prescription.patientNameOrCode} — {prescription.endName}
                </option>
              ))}
            </select>
          </FormField>

          {selectedPrescription && (
            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/30 p-4 text-sm">
              <p className="font-semibold">Linked Patient & Prescription</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">UHID:</span>{" "}
                  {selectedPrescription.uhid}
                </p>
                <p>
                  <span className="text-muted-foreground">Patient:</span>{" "}
                  {selectedPrescription.patientNameOrCode}
                </p>
                <p>
                  <span className="text-muted-foreground">Ward:</span>{" "}
                  {selectedPatient?.wardUnit ?? "Not available"}
                </p>
                <p>
                  <span className="text-muted-foreground">Diagnosis:</span>{" "}
                  {selectedPatient?.diagnosis ?? "Not available"}
                </p>
                <p>
                  <span className="text-muted-foreground">Doctor:</span>{" "}
                  {selectedPrescription.prescribingDoctor}
                </p>
                <p>
                  <span className="text-muted-foreground">Drug:</span>{" "}
                  {selectedPrescription.endName}
                </p>
                <p>
                  <span className="text-muted-foreground">Dose:</span>{" "}
                  {selectedPrescription.dose}
                </p>
                <p>
                  <span className="text-muted-foreground">Frequency:</span>{" "}
                  {selectedPrescription.frequency}
                </p>
                <p>
                  <span className="text-muted-foreground">
                    Prescribed quantity:
                  </span>{" "}
                  {selectedPrescription.quantityPrescribed}
                </p>
              </div>
            </div>
          )}

          <div className={FORM_GRID_CLASS}>
            <FormField
              label="Department Stock Before Issue"
              error={errors.departmentStockBefore?.message}
            >
              <Input
                type="number"
                min="0"
                placeholder="Enter verified stock balance"
                {...register("departmentStockBefore")}
              />
            </FormField>

            <FormField
              label="Actual Quantity Issued"
              error={errors.quantityIssued?.message}
            >
              <Input
                type="number"
                min="1"
                placeholder="Enter quantity issued"
                {...register("quantityIssued")}
              />
            </FormField>
          </div>

          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-sm text-muted-foreground">
              Calculated department stock after issue
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {stockAfter === null ? "—" : stockAfter}
            </p>
            {stockAfter !== null && stockAfter === 0 && (
              <p className="mt-1 text-sm text-destructive">
                Warning: this issue leaves zero stock.
              </p>
            )}
          </div>

          <FormField
            label="Dispensed / Administered By"
            error={errors.administeredBy?.message}
          >
            <Input
              placeholder="Enter authorized staff name or ID"
              {...register("administeredBy")}
            />
          </FormField>

          <FormField label="Remarks" error={errors.remarks?.message}>
            <Input
              placeholder="Optional notes or discrepancy details"
              {...register("remarks")}
            />
          </FormField>

          {prescriptions.length === 0 && (
            <p role="alert" className="text-sm text-destructive">
              No prescriptions are available. Create a prescription first.
            </p>
          )}

          {saveError && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}
        </form>
      </FormDialog>
    </section>
  );
}
