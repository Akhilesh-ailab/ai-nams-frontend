import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, ClipboardList, Plus, Search } from "lucide-react";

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
  cancellationSchema,
  type CancellationFormInput,
  type CancellationFormValues,
} from "@/lib/validations/cancellation";

import {
  addPrescription,
  cancelPrescription,
  getPatients,
  getPrescriptions,
  isPatientActive,
  isPrescriptionActive,
} from "@/lib/clinicalRecords";

import { usePermission } from "@/hooks/usePermission";
import type { PatientRecord } from "@/types/patient";
import {
  CANCELLATION_REASONS,
  type CancellationReason,
  type PrescriptionRecord,
  type UnadministeredOutcome,
} from "@/types/prescription";

const nowForDateTimeInput = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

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

const emptyCancelForm = (): CancellationFormInput => ({
  reason: "",
  eventAt: nowForDateTimeInput(),
  cancelledBy: "",
  remarks: "",
  hasUnadministered: false,
  unadministeredQuantity: "",
  unadministeredOutcome: "",
  witnessName: "",
});

export default function Prescriptions() {
  const { canManage, isReadOnly } = usePermission("prescriptions");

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

  const [cancelTarget, setCancelTarget] =
    useState<PrescriptionRecord | null>(null);
  const [cancelError, setCancelError] = useState("");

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

  const {
    register: registerCancel,
    handleSubmit: handleCancelSubmit,
    reset: resetCancel,
    watch: watchCancel,
    formState: { errors: cancelErrors, isSubmitting: isCancelling },
  } = useForm<CancellationFormInput, unknown, CancellationFormValues>({
    resolver: zodResolver(cancellationSchema),
    defaultValues: emptyCancelForm(),
  });

  const hasUnadministered = watchCancel("hasUnadministered");

  const selectedUhid = watch("uhid");

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.uhid === selectedUhid),
    [patients, selectedUhid],
  );

  // Only active patients can receive a new prescription.
  const filteredPatients = useMemo(() => {
    const query = patientSearch.trim().toLowerCase();
    const activePatients = patients.filter(isPatientActive);

    if (!query) return activePatients;

    return activePatients.filter((patient) =>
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

  const activeCount = prescriptions.filter(isPrescriptionActive).length;
  const cancelledCount = prescriptions.length - activeCount;

  const openCancelDialog = (prescription: PrescriptionRecord) => {
    if (!canManage) return;

    setCancelError("");
    resetCancel(emptyCancelForm());
    setCancelTarget(prescription);
  };

  const closeCancelDialog = () => {
    resetCancel(emptyCancelForm());
    setCancelError("");
    setCancelTarget(null);
  };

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
    {
      key: "status",
      label: "Status",
      render: (row) =>
        isPrescriptionActive(row) ? (
          <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
            Active
          </span>
        ) : (
          <div className="space-y-1">
            <span className="inline-flex rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
              Cancelled
            </span>
            {row.cancellation && (
              <p className="text-xs text-muted-foreground">
                {row.cancellation.reason}
              </p>
            )}
          </div>
        ),
    },
    {
      key: "id",
      label: "Action",
      render: (row) =>
        canManage && isPrescriptionActive(row) ? (
          <button
            type="button"
            onClick={() => openCancelDialog(row)}
            className="inline-flex items-center gap-1 rounded-md border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
          >
            <Ban className="h-3 w-3" />
            Cancel
          </button>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  const openNewPrescription = () => {
    if (!canManage) return;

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
    if (!canManage) return;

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

    if (!isPatientActive(patient)) {
      setSaveError(
        `Cannot prescribe: this patient is marked ${patient.status}.`,
      );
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
        status: "Active",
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

  const onCancelSubmit = async (data: CancellationFormValues) => {
    if (!canManage || !cancelTarget) return;

    setCancelError("");

    try {
      cancelPrescription(cancelTarget.id, {
        reason: data.reason as CancellationReason,
        eventAt: new Date(data.eventAt).toISOString(),
        cancelledAt: new Date().toISOString(),
        cancelledBy: data.cancelledBy.trim(),
        remarks: data.remarks.trim(),
        ...(data.hasUnadministered
          ? {
              unadministeredQuantity: Number(data.unadministeredQuantity),
              unadministeredOutcome:
                data.unadministeredOutcome as UnadministeredOutcome,
              witnessName: data.witnessName.trim(),
            }
          : {}),
      });

      setPrescriptions(getPrescriptions());
      closeCancelDialog();
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : "Unable to cancel the prescription.",
      );
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Prescriptions"
        subtitle={
          isReadOnly
            ? "View prescriptions for Essential Narcotic Drugs (END)."
            : "Create and manage prescriptions for Essential Narcotic Drugs (END)."
        }
        actionLabel={canManage ? "New Prescription" : undefined}
        actionIcon={canManage ? <Plus className="h-4 w-4" /> : undefined}
        onAction={canManage ? openNewPrescription : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Active Prescriptions
            </p>
            <p className="text-2xl font-bold tabular-nums">{activeCount}</p>
          </div>
        </div>

        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-destructive/10 p-3 text-destructive">
            <Ban className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Cancelled Prescriptions
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {cancelledCount}
            </p>
          </div>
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

      {canManage && (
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
      )}

      {canManage && (
        <FormDialog
          open={cancelTarget !== null}
          title="Cancel Prescription"
          onClose={closeCancelDialog}
          onSubmit={handleCancelSubmit(onCancelSubmit)}
          submitLabel="Confirm Cancellation"
          loading={isCancelling}
        >
          <form
            onSubmit={handleCancelSubmit(onCancelSubmit)}
            noValidate
            className={FORM_SCROLL_CLASS}
          >
            {cancelTarget && (
              <div className="space-y-1 rounded-xl border bg-muted/30 p-4 text-sm">
                <p className="font-semibold">
                  {cancelTarget.patientNameOrCode} · {cancelTarget.uhid}
                </p>
                <p>
                  {cancelTarget.endName} — {cancelTarget.dose},{" "}
                  {cancelTarget.frequency}
                </p>
                <p className="text-destructive">
                  Once cancelled, this prescription cannot be dispensed
                  against. This cannot be undone.
                </p>
              </div>
            )}

            <div className={FORM_GRID_CLASS}>
              <FormField
                label="Reason for Cancellation"
                error={cancelErrors.reason?.message}
              >
                <select
                  className={SELECT_CLASS}
                  {...registerCancel("reason")}
                >
                  <option value="">Select reason</option>
                  {CANCELLATION_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Date & Time of Event"
                error={cancelErrors.eventAt?.message}
              >
                <Input
                  type="datetime-local"
                  {...registerCancel("eventAt")}
                />
              </FormField>
            </div>

            <FormField
              label="Cancelled By"
              error={cancelErrors.cancelledBy?.message}
            >
              <Input
                placeholder="Name or ID of authorized staff"
                {...registerCancel("cancelledBy")}
              />
            </FormField>

            <FormField
              label="Remarks"
              error={cancelErrors.remarks?.message}
            >
              <Input
                placeholder="Details of why this prescription is cancelled"
                {...registerCancel("remarks")}
              />
            </FormField>

            <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
              <label className="flex items-start gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-primary"
                  {...registerCancel("hasUnadministered")}
                />
                <span>
                  Drug was already issued for this patient but not
                  administered
                </span>
              </label>

              {hasUnadministered && (
                <div className="space-y-3">
                  <div className={FORM_GRID_CLASS}>
                    <FormField
                      label="Unadministered Quantity (units)"
                      error={cancelErrors.unadministeredQuantity?.message}
                    >
                      <Input
                        type="number"
                        min="1"
                        placeholder="Units"
                        {...registerCancel("unadministeredQuantity")}
                      />
                    </FormField>

                    <FormField
                      label="Outcome"
                      error={cancelErrors.unadministeredOutcome?.message}
                    >
                      <select
                        className={SELECT_CLASS}
                        {...registerCancel("unadministeredOutcome")}
                      >
                        <option value="">Select outcome</option>
                        <option value="Returned to Central Pharmacy">
                          Returned to Central Pharmacy
                        </option>
                        <option value="Wasted / Destroyed">
                          Wasted / Destroyed
                        </option>
                      </select>
                    </FormField>
                  </div>

                  <FormField
                    label="Witness Name"
                    error={cancelErrors.witnessName?.message}
                  >
                    <Input
                      placeholder="Name of witnessing staff"
                      {...registerCancel("witnessName")}
                    />
                  </FormField>
                </div>
              )}
            </div>

            {cancelError && (
              <p className="text-sm text-destructive" role="alert">
                {cancelError}
              </p>
            )}
          </form>
        </FormDialog>
      )}
    </section>
  );
}