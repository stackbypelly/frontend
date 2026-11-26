import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import FormSteps from "./FormSteps";

const MAX_PHOTO_SIZE = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"];
const STORAGE_BUCKET = "member-passports";

const createRegistrationId = () => {
  const timestamp = Date.now();
  const suffix = crypto.randomUUID().slice(0, 8).toUpperCase();
  return `MOWN-OG-${timestamp}-${suffix}`;
};

const createPassportFilePath = (photoFile) => {
  const extension = photoFile.type === "image/png" ? "png" : "jpg";
  return `${crypto.randomUUID()}.${extension}`;
};

const schema = z.object({
  surname: z.string().trim().min(1, "Surname is required"),
  firstName: z.string().trim().min(1, "First name is required"),
  middleName: z.string().optional(),
  gender: z.string().min(1, "Select gender"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  maritalStatus: z.string().min(1, "Choose marital status"),
  nationality: z.string().trim().min(1, "Nationality is required"),
  stateOfOrigin: z.string().trim().min(1, "State of origin is required"),
  lgaOfOrigin: z.string().trim().min(1, "LGA is required"),
  placeOfBirth: z.string().trim().min(1, "Place of birth is required"),
  bloodGroup: z.string().min(1, "Blood group is required"),
  genotype: z.string().min(1, "Genotype is required"),

  phone: z.string().trim().min(1, "Phone number is required"),
  whatsapp: z.string().trim().min(1, "WhatsApp number is required"),
  email: z.string().trim().email("Enter a valid email"),
  residentialAddress: z.string().trim().min(1, "Residential address is required"),
  stateOfResidence: z.string().trim().min(1, "State of residence is required"),
  lgaOfResidence: z.string().trim().min(1, "LGA of residence is required"),
  emergencyContactName: z.string().trim().min(1, "Emergency contact name is required"),
  emergencyContactPhone: z.string().trim().min(1, "Emergency contact phone is required"),
  emergencyContactRelationship: z.string().trim().min(1, "Relationship is required"),

  membershipNumber: z
    .string()
    .trim()
    .min(1, "Membership / Service Number is required")
    .regex(/^MOWN\/NC\/\d{4,}$/, "Use the format MOWN/NC/0001"),

  dateJoined: z.string().optional(),
  yearJoined: z.string().optional(),
  areaCommandId: z.string().optional(),
  unit: z.string().optional(),
  currentRank: z.string().optional(),
  previousRank: z.string().optional(),
  currentAppointment: z.string().optional(),
  previousAppointment: z.string().optional(),
  training: z.string().optional(),
  qualification: z.string().optional(),
  membershipStatus: z.string().optional(),
  previousCommand: z.string().optional(),
  dateTransferred: z.string().optional(),
  education: z.string().optional(),
  institution: z.string().optional(),
  course: z.string().optional(),
  occupation: z.string().optional(),
  employer: z.string().optional(),
  officeAddress: z.string().optional(),
  skills: z.string().optional(),
  certifications: z.string().optional(),
  religion: z.string().optional(),
  nextOfKin: z.string().optional(),
  nextOfKinPhone: z.string().optional(),
  nextOfKinAddress: z.string().optional(),
  additionalInformation: z.string().optional(),

  declarationAccepted: z.boolean().refine(
    (value) => value === true,
    "You must accept the declaration"
  ),
});

const fieldsByStep = {
  1: [
    "surname",
    "firstName",
    "gender",
    "dateOfBirth",
    "maritalStatus",
    "nationality",
    "stateOfOrigin",
    "lgaOfOrigin",
    "placeOfBirth",
    "bloodGroup",
    "genotype",
  ],
  2: [
    "phone",
    "whatsapp",
    "email",
    "residentialAddress",
    "stateOfResidence",
    "lgaOfResidence",
    "emergencyContactName",
    "emergencyContactPhone",
    "emergencyContactRelationship",
  ],
  3: ["membershipNumber"],
  4: [],
  5: ["declarationAccepted"],
};

const RegistrationForm = ({ onSubmitSuccess, initialData = {} }) => {
  const [step, setStep] = useState(1);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [commands, setCommands] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    control,
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      declarationAccepted: false,
      ...initialData,
    },
  });

  const previewImage = useMemo(() => {
    if (!photoFile) return "";
    return URL.createObjectURL(photoFile);
  }, [photoFile]);

  const watchedValues = useWatch({
    control,
    name: [
      "firstName",
      "surname",
      "email",
      "phone",
      "membershipNumber",
      "areaCommandId",
    ],
  });

  // Load commands from Supabase.
  useEffect(() => {
    let active = true;

    const loadCommands = async () => {
      const { data, error: commandsError } = await supabase
        .from("commands")
        .select("id, name")
        .order("name");

      if (!active) return;

      if (commandsError) {
        console.error("Could not load commands:", commandsError.message);
        return;
      }

      setCommands(data ?? []);
    };

    loadCommands();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    setPhotoError("");
    setError("");

    if (!file) {
      setPhotoFile(null);
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setPhotoFile(null);
      event.target.value = "";
      setPhotoError("Please upload a JPEG or PNG image.");
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoFile(null);
      event.target.value = "";
      setPhotoError("The passport photograph must not exceed 2 MB.");
      return;
    }

    setPhotoFile(file);
  };

  const goNext = async () => {
    setError("");

    if (step === 1 && !photoFile) {
      setPhotoError("Passport photograph is required.");
      return;
    }

    const fields = fieldsByStep[step] ?? [];
    const isValid = fields.length > 0 ? await trigger(fields) : true;

    if (isValid) {
      setStep((current) => Math.min(current + 1, 6));
    }
  };

  const goBack = () => {
    setError("");
    setStep((current) => Math.max(current - 1, 1));
  };

  const onSubmit = async (formValues) => {
    if (!photoFile) {
      setStep(1);
      setPhotoError("Passport photograph is required.");
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(photoFile.type)) {
      setStep(1);
      setPhotoError("Please upload a JPEG or PNG image.");
      return;
    }

    if (photoFile.size > MAX_PHOTO_SIZE) {
      setStep(1);
      setPhotoError("The passport photograph must not exceed 2 MB.");
      return;
    }

    if (!formValues.declarationAccepted) {
      setStep(5);
      setError("Please accept the declaration before submitting.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setPhotoError("");

    let uploadedPath = null;

    try {
      // 1. Generate a unique registration ID.
      const registrationId = createRegistrationId();

      // 2. Upload the passport image directly to Supabase Storage.
      const filePath = createPassportFilePath(photoFile);

      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, photoFile, {
            contentType: photoFile.type,
            cacheControl: "3600",
            upsert: false,
          });

      if (uploadError) {
        throw new Error(`Passport upload failed: ${uploadError.message}`);
      }

      uploadedPath = uploadData.path;

      // 3. Insert the member registration.
      const { error: insertError } = await supabase
        .from("member")
        .insert({
          registration_id: registrationId,
          first_name: formValues.firstName.trim(),
          surname: formValues.surname.trim(),
          email: formValues.email.trim().toLowerCase(),
          phone: formValues.phone.trim(),
          membership_number: formValues.membershipNumber.trim(),
          registration_data: formValues,
          passport_photo_path: uploadedPath,
          status: "Pending Review",
        });

      if (insertError) {
        throw new Error(`Could not save registration: ${insertError.message}`);
      }

      // 4. Notify the success page.
      onSubmitSuccess({
        registrationId,
        firstName: formValues.firstName.trim(),
        surname: formValues.surname.trim(),
        createdAt: new Date().toISOString(),
        status: "Pending Review",
      });
    } catch (err) {
      console.error("Registration error:", err);

      setError(err.message || "Registration failed. Please try again.");

      if (uploadedPath) {
        console.warn(
          "Passport uploaded but registration failed. An authorized cleanup may be needed:",
          uploadedPath
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FormSteps currentStep={step} />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-3xl border border-slate-200 bg-transparent p-6"
      >
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">
                Step 1 of 6
              </p>
              <h2 className="text-2xl font-semibold text-slate-900">
                Personal Information
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="md:col-span-2 flex flex-col gap-2 text-sm font-medium text-slate-700">
                Passport Photograph
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handlePhotoChange}
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />

                <div className="flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
                  {previewImage ? (
                    <img
                      src={previewImage}
                      alt="Passport preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <ImagePlus className="text-slate-400" size={32} />
                  )}
                </div>

                <span className="text-xs text-slate-500">
                  JPEG or PNG. Maximum file size: 2 MB.
                </span>

                {photoError && (
                  <span className="text-xs text-red-600">{photoError}</span>
                )}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Surname
                <input {...register("surname")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.surname && <span className="text-xs text-red-600">{errors.surname.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                First Name
                <input {...register("firstName")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.firstName && <span className="text-xs text-red-600">{errors.firstName.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Middle Name
                <input {...register("middleName")} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Gender
                <select {...register("gender")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                {errors.gender && <span className="text-xs text-red-600">{errors.gender.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Date of Birth
                <input type="date" {...register("dateOfBirth")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.dateOfBirth && <span className="text-xs text-red-600">{errors.dateOfBirth.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Marital Status
                <select {...register("maritalStatus")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
                {errors.maritalStatus && <span className="text-xs text-red-600">{errors.maritalStatus.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Nationality
                <input {...register("nationality")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.nationality && <span className="text-xs text-red-600">{errors.nationality.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                State of Origin
                <input {...register("stateOfOrigin")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.stateOfOrigin && <span className="text-xs text-red-600">{errors.stateOfOrigin.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                LGA of Origin
                <input {...register("lgaOfOrigin")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.lgaOfOrigin && <span className="text-xs text-red-600">{errors.lgaOfOrigin.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Place of Birth
                <input {...register("placeOfBirth")} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.placeOfBirth && <span className="text-xs text-red-600">{errors.placeOfBirth.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Blood Group
                <select {...register("bloodGroup")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                {errors.bloodGroup && <span className="text-xs text-red-600">{errors.bloodGroup.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Genotype
                <select {...register("genotype")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  {["AA", "AS", "SS", "AC", "SC"].map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                {errors.genotype && <span className="text-xs text-red-600">{errors.genotype.message}</span>}
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">Step 2 of 6</p>
            <h2 className="text-2xl font-semibold text-slate-900">Contact Information</h2>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["phone", "Phone Number"],
                ["whatsapp", "WhatsApp Number"],
                ["email", "Email Address"],
                ["stateOfResidence", "State of Residence"],
                ["lgaOfResidence", "LGA of Residence"],
                ["emergencyContactName", "Emergency Contact Name"],
                ["emergencyContactPhone", "Emergency Contact Phone"],
                ["emergencyContactRelationship", "Relationship"],
              ].map(([name, label]) => (
                <label key={name} className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                  {label}
                  <input type={name === "email" ? "email" : "text"} {...register(name)} className="rounded-xl border border-slate-300 px-3 py-2" />
                  {errors[name] && <span className="text-xs text-red-600">{errors[name].message}</span>}
                </label>
              ))}

              <label className="md:col-span-2 flex flex-col gap-2 text-sm font-medium text-slate-700">
                Residential Address
                <textarea {...register("residentialAddress")} rows={3} className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.residentialAddress && <span className="text-xs text-red-600">{errors.residentialAddress.message}</span>}
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">Step 3 of 6</p>
            <h2 className="text-2xl font-semibold text-slate-900">Man O' War Information</h2>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Membership / Service Number
                <input {...register("membershipNumber")} placeholder="MOWN/NC/0001" className="rounded-xl border border-slate-300 px-3 py-2" />
                {errors.membershipNumber && <span className="text-xs text-red-600">{errors.membershipNumber.message}</span>}
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Date Joined Man O' War
                <input type="date" {...register("dateJoined")} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Year Joined
                <input {...register("yearJoined")} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Area Command
                <select {...register("areaCommandId")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  {commands.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>

              {[
                ["unit", "Unit / Division"],
                ["currentRank", "Current Rank"],
                ["previousRank", "Previous Rank"],
                ["currentAppointment", "Current Appointment"],
                ["previousAppointment", "Previous Appointment"],
                ["training", "Training / Courses Attended"],
                ["qualification", "Highest Man O' War Qualification"],
              ].map(([name, label]) => (
                <label key={name} className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                  {label}
                  <input {...register(name)} className="rounded-xl border border-slate-300 px-3 py-2" />
                </label>
              ))}

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Membership Status
                <select {...register("membershipStatus")} className="rounded-xl border border-slate-300 px-3 py-2">
                  <option value="">Select</option>
                  {["Active", "Inactive", "Reserve", "Other"].map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Previous Command
                <input {...register("previousCommand")} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Date Transferred
                <input type="date" {...register("dateTransferred")} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">Step 4 of 6</p>
            <h2 className="text-2xl font-semibold text-slate-900">Education & Occupation</h2>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["education", "Highest Educational Qualification"],
                ["institution", "Institution Attended"],
                ["course", "Course of Study"],
                ["occupation", "Occupation"],
                ["employer", "Employer / Organisation"],
                ["officeAddress", "Office Address"],
                ["skills", "Professional Skills"],
                ["certifications", "Professional Certifications"],
              ].map(([name, label]) => (
                <label key={name} className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                  {label}
                  <input {...register(name)} className="rounded-xl border border-slate-300 px-3 py-2" />
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">Step 5 of 6</p>
            <h2 className="text-2xl font-semibold text-slate-900">Additional Information</h2>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["religion", "Religion"],
                ["nextOfKin", "Next of Kin"],
                ["nextOfKinPhone", "Next of Kin Phone"],
              ].map(([name, label]) => (
                <label key={name} className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                  {label}
                  <input {...register(name)} className="rounded-xl border border-slate-300 px-3 py-2" />
                </label>
              ))}

              <label className="md:col-span-2 flex flex-col gap-2 text-sm font-medium text-slate-700">
                Next of Kin Address
                <textarea {...register("nextOfKinAddress")} rows={3} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="md:col-span-2 flex flex-col gap-2 text-sm font-medium text-slate-700">
                Medical Information / Additional Comments
                <textarea {...register("additionalInformation")} rows={4} className="rounded-xl border border-slate-300 px-3 py-2" />
              </label>

              <label className="md:col-span-2 flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <input type="checkbox" {...register("declarationAccepted")} className="mt-1 h-4 w-4" />
                <span>
                  I hereby declare that the information provided is true,
                  accurate, and complete to the best of my knowledge.
                </span>
              </label>

              {errors.declarationAccepted && (
                <span className="md:col-span-2 text-xs text-red-600">
                  {errors.declarationAccepted.message}
                </span>
              )}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">Step 6 of 6</p>
            <h2 className="text-2xl font-semibold text-slate-900">Review & Submit</h2>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">Registration Summary</h3>

              <div className="mt-3 grid gap-3 text-sm text-slate-700 md:grid-cols-2">
                <div><span className="font-semibold">Name:</span> {watchedValues.firstName} {watchedValues.surname}</div>
                <div><span className="font-semibold">Email:</span> {watchedValues.email}</div>
                <div><span className="font-semibold">Phone:</span> {watchedValues.phone}</div>
                <div><span className="font-semibold">Membership Number:</span> {watchedValues.membershipNumber}</div>
                <div>
                  <span className="font-semibold">Area Command:</span>{" "}
                  {commands.find((item) => item.id === watchedValues.areaCommandId)?.name || "Not selected"}
                </div>
                <div><span className="font-semibold">Passport:</span> {photoFile?.name || "Not selected"}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#022969]/20 bg-[#022969]/5 p-4 text-sm text-[#022969]">
              Please confirm that all information is correct. Once submitted,
              your registration will be reviewed by the Ogun State Command.
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 1 || isSubmitting}
            className="flex items-center justify-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeft size={16} /> Back
          </button>

          {step < 6 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 rounded-full bg-[#022969] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 size={16} />
              {isSubmitting ? "Uploading & submitting..." : "Submit Registration"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default RegistrationForm;