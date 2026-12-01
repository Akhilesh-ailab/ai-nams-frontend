import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Search,
  UserRound,
  UserRoundPlus,
  UserRoundX,
} from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import FormDialog from "@/components/common/FormDialog";
import FormField from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";

import { GENDER_OPTIONS, DEPARTMENT_OPTIONS } from "@/constants/clinicalOptions";
import {
  FORM_GRID_CLASS,
  FORM_SCROLL_CLASS,
  SELECT_CLASS,
} from "@/constants/formStyles";

import {
  patientSchema,
  type PatientFormInput,
  type PatientFormValues,
} from "@/lib/validations/patient";

import {
  PATIENT_STATUS_OPTIONS,
  patientStatusSchema,
  type PatientStatusFormInput,
  type PatientStatusFormValues,
} from "@/lib/validations/patientStatus";

import {
  addPatient,
  changePatientStatus,
  findPatientByUhid,
  getPatients,
  getPrescriptions,
  isPatientActive,
  isPrescriptionActive,
  type UnadministeredDetails,
} from "@/lib/clinicalRecords";

import { usePermission } from "@/hooks/usePermission";
import type {
  Gender,
  PatientRecord,
  PatientStatusChange,
} from "@/types/patient";
import type {
  PrescriptionRecord,
  UnadministeredOutcome,
} from "@/types/prescription";

const nowForDateTimeInput = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

const emptyForm: PatientFormInput = {
  registeredOn: new Date().toISOString().slice(0, 10),
  uhid: "",
  patientNameOrCode: "",
  age: "",
  weight: "",
  gender: "",
  wardUnit: "",
  diagnosis: "",
};

const emptyStatusForm = (): PatientStatusFormInput => ({
  status: "",
  eventAt: nowForDateTimeInput(),
  recordedBy: "",
  remarks: "",
});

interface UnadministeredEntry {
  checked: boolean;
  quantity: string;
  outcome: string;
  witness: string;
}

const emptyUnadministered: UnadministeredEntry = {
  checked: false,
  quantity: "",
  outcome: "",
  witness: "",
};

export default function Patients() {
  const { canManage, isReadOnly } = usePermission("patientRecords");

  const [patients, setPatients] = useState<PatientRecord[]>(() =>
    getPatients(),
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [existingUhid, setExistingUhid] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  // Status change dialog
  const [statusTarget, setStatusTarget] = useState<PatientRecord | null>(null);
  const [targetPrescriptions, setTargetPrescriptions] = useState<
    PrescriptionRecord[]
  >([]);
  const [unadministered, setUnadministered] = useState<
    Record<string, UnadministeredEntry>
  >({});
  const [statusError, setStatusError] = useState("");
  const [notice, setNotice] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormInput, unknown, PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: emptyForm,
  });

  const {
    register: registerStatus,
    handleSubmit: handleStatusSubmit,
    reset: resetStatus,
    formState: { errors: statusErrors, isSubmitting: isChangingStatus },
  } = useForm<PatientStatusFormInput, unknown, PatientStatusFormValues>({
    resolver: zodResolver(patientStatusSchema),
    defaultValues: emptyStatusForm(),
  });

  const existingPatient = useMemo(
    () =>
      existingUhid.trim()
        ? findPatientByUhid(existingUhid)
        : undefined,
    [existingUhid, patients],
  );

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return patients;

    return patients.filter((patient) =>
      [
        patient.uhid,
        patient.patientNameOrCode,
        patient.diagnosis,
        patient.wardUnit,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [patients, search]);

  const activeCount = patients.filter(isPatientActive).length;

  const openRegistration = () => {
    if (!canManage) return;

    reset({
      ...emptyForm,
      registeredOn: new Date().toISOString().slice(0, 10),
    });

    setExistingUhid("");
    setLookupMessage("");
    setSaveError("");
    setDialogOpen(true);
  };

  const closeDialog = () => {
    reset(emptyForm);
    setExistingUhid("");
    setLookupMessage("");
    setSaveError("");
    setDialogOpen(false);
  };

  const openStatusDialog = (patient: PatientRecord) => {
    if (!canManage) return;

    const patientUhid = patient.uhid.trim().toLowerCase();

    setTargetPrescriptions(
      getPrescriptions().filter(
        (prescription) =>
          prescription.uhid.trim().toLowerCase() === patientUhid &&
          isPrescriptionActive(prescription),
      ),
    );
    setUnadministered({});
    setStatusError("");
    resetStatus(emptyStatusForm());
    setStatusTarget(patient);
  };

  const closeStatusDialog = () => {
    resetStatus(emptyStatusForm());
    setUnadministered({});
    setTargetPrescriptions([]);
    setStatusError("");
    setStatusTarget(null);
  };

  const updateUnadministered = (
    id: string,
    patch: Partial<UnadministeredEntry>,
  ) => {
    setUnadministered((previous) => ({
      ...previous,
      [id]: { ...(previous[id] ?? emptyUnadministered), ...patch },
    }));
  };

  const columns: Column<PatientRecord>[] = [
    {
      key: "uhid",
      label: "UHID",
      render: (patient) => (
        <span className="font-semibold text-primary">{patient.uhid}</span>
      ),
    },
    {
      key: "patientNameOrCode",
      label: "Patient Name / Code",
      render: (patient) => (
        <span className="font-semibold">{patient.patientNameOrCode}</span>
      ),
    },
    { key: "age", label: "Age" },
    {
      key: "weight",
      label: "Weight",
      render: (patient) => <span>{patient.weight} kg</span>,
    },
    { key: "gender", label: "Gender" },
    { key: "wardUnit", label: "Ward / Unit" },
    { key: "diagnosis", label: "Diagnosis" },
    { key: "registeredOn", label: "Registered On" },
    {
      key: "status",
      label: "Status",
      render: (patient) =>
        isPatientActive(patient) ? (
          <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
            Active
          </span>
        ) : (
          <div className="space-y-1">
            <span
              className={
                patient.status === "Deceased"
                  ? "inline-flex rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive"
                  : "inline-flex rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600"
              }
            >
              {patient.status}
            </span>
            {patient.statusChange && (
              <p className="text-xs text-muted-foreground">
                {patient.statusChange.eventAt.slice(0, 10)}
              </p>
            )}
          </div>
        ),
    },
    {
      key: "id",
      label: "Action",
      render: (patient) =>
        canManage && isPatientActive(patient) ? (
          <button
            type="button"
            onClick={() => openStatusDialog(patient)}
            className="inline-flex items-center gap-1 rounded-md border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
          >
            <UserRoundX className="h-3 w-3" />
            Change Status
          </button>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  const lookupExistingPatient = () => {
    const query = existingUhid.trim();

    if (!query) {
      setLookupMessage("Enter a UHID to search.");
      return;
    }

    const match = findPatientByUhid(query);

    if (match) {
      setLookupMessage(
        `Patient found: ${match.patientNameOrCode} (${match.uhid}). Use the existing record instead of registering again.`,
      );
      return;
    }

    setLookupMessage(
      "No patient found with this UHID. You can register a new patient.",
    );
  };

  const onSubmit = async (data: PatientFormValues) => {
    if (!canManage) return;

    setSaveError("");

    const normalizedUhid = data.uhid.trim().toUpperCase();

    if (findPatientByUhid(normalizedUhid)) {
      setError("uhid", {
        type: "manual",
        message: "This UHID is already registered. Search for the existing patient.",
      });
      return;
    }

    try {
      const record: PatientRecord = {
        id: `PAT-${Date.now()}`,
        uhid: normalizedUhid,
        patientNameOrCode: data.patientNameOrCode.trim(),
        age: Number(data.age),
        weight: Number(data.weight),
        gender: data.gender as Gender,
        wardUnit: data.wardUnit,
        diagnosis: data.diagnosis.trim(),
        registeredOn: data.registeredOn,
        status: "Active",
      };

      addPatient(record);
      setPatients(getPatients());
      closeDialog();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save the patient. Please try again.",
      );
    }
  };

  const onStatusSubmit = async (data: PatientStatusFormValues) => {
    if (!canManage || !statusTarget) return;

    setStatusError("");

    // Check any "issued but not administered" entries.
    const details: Record<string, UnadministeredDetails> = {};

    for (const prescription of targetPrescriptions) {
      const entry = unadministered[prescription.id];

      if (!entry?.checked) continue;

      const quantity = Number(entry.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        setStatusError(
          `${prescription.id}: enter the unadministered quantity as a whole number (at least 1).`,
        );
        return;
      }

      if (!entry.outcome) {
        setStatusError(
          `${prescription.id}: select what happened to the unadministered drug.`,
        );
        return;
      }

      if (!entry.witness.trim()) {
        setStatusError(`${prescription.id}: witness name is required.`);
        return;
      }

      details[prescription.id] = {
        unadministeredQuantity: quantity,
        unadministeredOutcome: entry.outcome as UnadministeredOutcome,
        witnessName: entry.witness.trim(),
      };
    }

    try {
      const cancelledCount = changePatientStatus(
        statusTarget.uhid,
        {
          status: data.status as PatientStatusChange["status"],
          eventAt: new Date(data.eventAt).toISOString(),
          recordedAt: new Date().toISOString(),
          recordedBy: data.recordedBy.trim(),
          remarks: data.remarks.trim(),
        },
        details,
      );

      setPatients(getPatients());
      setNotice(
        `${statusTarget.patientNameOrCode} marked ${data.status}. ${cancelledCount} active prescription(s) cancelled.`,
      );
      setTimeout(() => setNotice(""), 6000);
      closeStatusDialog();
    } catch (error) {
      setStatusError(
        error instanceof Error
          ? error.message
          : "Unable to change the patient status.",
      );
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Patients"
        subtitle={
          isReadOnly
            ? "View registered patients receiving Essential Narcotic Drugs (END)."
            : "Manage patients receiving Essential Narcotic Drugs (END)."
        }
        actionLabel={canManage ? "Register Patient" : undefined}
        actionIcon={canManage ? <Plus className="h-4 w-4" /> : undefined}
        onAction={canManage ? openRegistration : undefined}
      />

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Registered Patients
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {patients.length}
            </p>
          </div>
        </div>

        <div className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4">
          <div className="rounded-lg bg-emerald-500/10 p-3 text-emerald-600">
            <UserRoundPlus className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Active Patients</p>
            <p className="text-2xl font-bold tabular-nums">{activeCount}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label="Search registered patients"
            placeholder="Search by UHID, name, ward, diagnosis..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <p className="text-sm text-muted-foreground">
          Showing {filteredPatients.length} of {patients.length} records
        </p>
      </div>

      <div className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
        <DataTable
          columns={columns}
          rows={filteredPatients}
          getRowId={(patient) => patient.id}
          emptyMessage={
            search
              ? "No patients match your search."
              : "No patients registered yet."
          }
        />
      </div>

      {canManage && (
        <FormDialog
          open={dialogOpen}
          title="Register Patient"
          onClose={closeDialog}
          onSubmit={handleSubmit(onSubmit)}
          submitLabel="Save Patient"
          loading={isSubmitting}
        >
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className={FORM_SCROLL_CLASS}
          >
            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
              <p className="text-sm font-semibold">
                Find an existing patient
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Enter existing UHID"
                  value={existingUhid}
                  onChange={(event) => {
                    setExistingUhid(event.target.value);
                    setLookupMessage("");
                  }}
                />

                <button
                  type="button"
                  onClick={lookupExistingPatient}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
                >
                  Search
                </button>
              </div>

              {lookupMessage && (
                <p className="text-sm text-muted-foreground" role="status">
                  {lookupMessage}
                </p>
              )}

              {existingPatient && (
                <div className="rounded-lg bg-primary/5 p-3 text-sm">
                  <p className="font-semibold">
                    {existingPatient.patientNameOrCode}
                  </p>
                  <p>UHID: {existingPatient.uhid}</p>
                  <p>
                    {existingPatient.age} years · {existingPatient.weight} kg ·{" "}
                    {existingPatient.gender}
                  </p>
                  <p>Ward: {existingPatient.wardUnit}</p>
                  <p>Status: {existingPatient.status ?? "Active"}</p>
                </div>
              )}
            </div>

            <div className={FORM_GRID_CLASS}>
              <FormField
                label="Date of Registration"
                error={errors.registeredOn?.message}
              >
                <Input type="date" {...register("registeredOn")} />
              </FormField>

              <FormField label="UHID" error={errors.uhid?.message}>
                <Input
                  placeholder="Enter unique UHID"
                  autoComplete="off"
                  {...register("uhid", {
                    onChange: () => clearErrors("uhid"),
                  })}
                />
              </FormField>
            </div>

            <FormField
              label="Patient Name or Code"
              error={errors.patientNameOrCode?.message}
            >
              <Input
                placeholder="e.g. P-4402"
                autoComplete="off"
                {...register("patientNameOrCode")}
              />
            </FormField>

            <div className={FORM_GRID_CLASS}>
              <FormField label="Age (years)" error={errors.age?.message}>
                <Input
                  type="number"
                  min="0"
                  max="130"
                  placeholder="e.g. 58"
                  {...register("age")}
                />
              </FormField>

              <FormField label="Weight (kg)" error={errors.weight?.message}>
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="500"
                  placeholder="e.g. 68.5"
                  {...register("weight")}
                />
              </FormField>
            </div>

            <div className={FORM_GRID_CLASS}>
              <FormField label="Gender" error={errors.gender?.message}>
                <select className={SELECT_CLASS} {...register("gender")}>
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((gender) => (
                    <option key={gender} value={gender}>
                      {gender}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Ward / Unit" error={errors.wardUnit?.message}>
                <select className={SELECT_CLASS} {...register("wardUnit")}>
                  <option value="">Select ward / unit</option>
                  {DEPARTMENT_OPTIONS.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Diagnosis" error={errors.diagnosis?.message}>
              <Input
                placeholder="e.g. Cancer pain (palliative)"
                {...register("diagnosis")}
              />
            </FormField>

            {saveError && (
              <p role="alert" className="text-sm text-destructive">
                {saveError}
              </p>
            )}
          </form>
        </FormDialog>
      )}

      {canManage && (
        <FormDialog
          open={statusTarget !== null}
          title="Change Patient Status"
          onClose={closeStatusDialog}
          onSubmit={handleStatusSubmit(onStatusSubmit)}
          submitLabel="Confirm Status Change"
          loading={isChangingStatus}
        >
          <form
            onSubmit={handleStatusSubmit(onStatusSubmit)}
            noValidate
            className={FORM_SCROLL_CLASS}
          >
            {statusTarget && (
              <div className="space-y-1 rounded-xl border bg-muted/30 p-4 text-sm">
                <p className="font-semibold">
                  {statusTarget.patientNameOrCode} · {statusTarget.uhid}
                </p>
                <p>
                  {statusTarget.wardUnit} · {statusTarget.diagnosis}
                </p>
                <p className="text-destructive">
                  {targetPrescriptions.length > 0
                    ? `${targetPrescriptions.length} active prescription(s) will be cancelled and no further drugs can be dispensed for this patient. This cannot be undone.`
                    : "This patient has no active prescriptions. No further drugs can be dispensed or prescribed. This cannot be undone."}
                </p>
              </div>
            )}

            <div className={FORM_GRID_CLASS}>
              <FormField
                label="New Status"
                error={statusErrors.status?.message}
              >
                <select
                  className={SELECT_CLASS}
                  {...registerStatus("status")}
                >
                  <option value="">Select status</option>
                  {PATIENT_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Date & Time of Event"
                error={statusErrors.eventAt?.message}
              >
                <Input
                  type="datetime-local"
                  {...registerStatus("eventAt")}
                />
              </FormField>
            </div>

            <FormField
              label="Recorded By"
              error={statusErrors.recordedBy?.message}
            >
              <Input
                placeholder="Name or ID of authorized staff"
                {...registerStatus("recordedBy")}
              />
            </FormField>

            <FormField
              label="Remarks"
              error={statusErrors.remarks?.message}
            >
              <Input
                placeholder="Details (e.g. time of death confirmed by Dr. ...)"
                {...registerStatus("remarks")}
              />
            </FormField>

            {targetPrescriptions.length > 0 && (
              <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
                <p className="text-sm font-semibold">
                  Drug issued but not administered?
                </p>
                <p className="text-xs text-muted-foreground">
                  Tick any prescription where the drug was already issued to
                  the ward but not given to the patient.
                </p>

                {targetPrescriptions.map((prescription) => {
                  const entry =
                    unadministered[prescription.id] ?? emptyUnadministered;

                  return (
                    <div
                      key={prescription.id}
                      className="space-y-3 border-t border-border/60 pt-3 first:border-t-0 first:pt-0"
                    >
                      <label className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 accent-primary"
                          checked={entry.checked}
                          onChange={(event) =>
                            updateUnadministered(prescription.id, {
                              checked: event.target.checked,
                            })
                          }
                        />
                        <span>
                          {prescription.id} — {prescription.endName} (
                          {prescription.dose}, {prescription.frequency})
                        </span>
                      </label>

                      {entry.checked && (
                        <div className="space-y-3">
                          <div className={FORM_GRID_CLASS}>
                            <Input
                              type="number"
                              min="1"
                              placeholder="Units not administered"
                              value={entry.quantity}
                              onChange={(event) =>
                                updateUnadministered(prescription.id, {
                                  quantity: event.target.value,
                                })
                              }
                            />

                            <select
                              className={SELECT_CLASS}
                              value={entry.outcome}
                              onChange={(event) =>
                                updateUnadministered(prescription.id, {
                                  outcome: event.target.value,
                                })
                              }
                            >
                              <option value="">Select outcome</option>
                              <option value="Returned to Central Pharmacy">
                                Returned to Central Pharmacy
                              </option>
                              <option value="Wasted / Destroyed">
                                Wasted / Destroyed
                              </option>
                            </select>
                          </div>

                          <Input
                            placeholder="Witness name"
                            value={entry.witness}
                            onChange={(event) =>
                              updateUnadministered(prescription.id, {
                                witness: event.target.value,
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {statusError && (
              <p role="alert" className="text-sm text-destructive">
                {statusError}
              </p>
            )}
          </form>
        </FormDialog>
      )}
    </section>
  );
}