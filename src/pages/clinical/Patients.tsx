import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, UserRound, UserRoundPlus } from "lucide-react";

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
  addPatient,
  findPatientByUhid,
  getPatients,
} from "@/lib/clinicalRecords";

import type { Gender, PatientRecord } from "@/types/patient";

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
];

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

export default function Patients() {
  const [patients, setPatients] = useState<PatientRecord[]>(() =>
    getPatients(),
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [existingUhid, setExistingUhid] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");
  const [saveError, setSaveError] = useState("");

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

  const openRegistration = () => {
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

  return (
    <section className="space-y-6">
      <PageHeader
        title="Patients"
        subtitle="Manage patients receiving Essential Narcotic Drugs (END)."
        actionLabel="Register Patient"
        actionIcon={<Plus className="h-4 w-4" />}
        onAction={openRegistration}
      />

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
            <p className="text-sm text-muted-foreground">
              Search Results
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {filteredPatients.length}
            </p>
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
    </section>
  );
}