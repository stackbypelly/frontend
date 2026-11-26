import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { supabase } from "../lib/supabase";

const AdminLoginPage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      // 1. Authenticate using Supabase Auth.
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });

      if (loginError) {
        throw loginError;
      }

      if (!data.user) {
        throw new Error("Unable to verify your account.");
      }

      const userId = data.user.id;

      // 2. Check the user's superadmin profile.
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", userId)
          .maybeSingle();

      if (profileError) {
        throw new Error(
          `Profile verification failed: ${profileError.message}`
        );
      }

      if (!profile || profile.role !== "superadmin") {
        throw new Error(
          "Access denied. Only the superadmin can access this portal."
        );
      }

      // 3. Authentication and authorization succeeded.
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      // Ensure an unauthorized or failed login leaves no active session.
      await supabase.auth.signOut();

      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#022969] text-white">
            <Lock size={24} />
          </div>

          <h1 className="mt-4 text-2xl font-semibold text-slate-900">
           Admin Sign In
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Secure access to the Man O' War Nigeria Ogun State Command portal.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex items-center gap-3 rounded-2xl border border-slate-300 px-3 py-3 text-sm text-slate-700">
            <Mail size={16} className="text-slate-400" />
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              placeholder="Email address"
              autoComplete="username"
              className="w-full border-0 outline-none"
              required
            />
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-slate-300 px-3 py-3 text-sm text-slate-700">
            <Lock size={16} className="text-slate-400" />
            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              placeholder="Password"
              autoComplete="current-password"
              className="w-full border-0 outline-none"
              required
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </main>
  );
};

export default AdminLoginPage;





// import { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { Lock, Mail } from "lucide-react";
// import { supabase } from "../lib/supabase";

// const AdminLoginPage = () => {
//   const navigate = useNavigate();

//   const [form, setForm] = useState({
//     email: "",
//     password: "",
//   });

//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     setLoading(true);
//     setError("");

//     try {
//       // Step 1: Authenticate with Supabase.
//       const { data: loginData, error: loginError } =
//         await supabase.auth.signInWithPassword({
//           email: form.email.trim(),
//           password: form.password,
//         });

//       if (loginError) throw loginError;

//       if (!loginData.user || !loginData.session) {
//         throw new Error("Login succeeded, but no active session was created.");
//       }

//       console.log("Supabase login successful:", loginData.user.id);

//       // Step 2: Verify the user's profile.
//       const { data: profile, error: profileError } = await supabase
//         .from("profiles")
//         .select("id, full_name, role")
//         .eq("id", loginData.user.id)
//         .maybeSingle();

//       if (profileError) {
//         console.error("Profile lookup error:", profileError);
//         throw new Error(
//           `Could not verify admin profile: ${profileError.message}`
//         );
//       }

//       console.log("Retrieved admin profile:", profile);

//       if (!profile) {
//         throw new Error(
//           "No profile was found for this account. Check the profiles table."
//         );
//       }

//       if (profile.role !== "superadmin") {
//         throw new Error(
//           `Access denied. Your account role is "${profile.role}", but "superadmin" is required.`
//         );
//       }

//       // Step 3: Confirm that the session is available.
//       const { data: sessionData, error: sessionError } =
//         await supabase.auth.getSession();

//       if (sessionError || !sessionData.session) {
//         throw new Error("Your session could not be confirmed. Please sign in again.");
//       }

//       // Step 4: Navigate to the dashboard.
//       navigate("/admin/dashboard", { replace: true });

//     } catch (err) {
//       console.error("Admin login failed:", err);

//       await supabase.auth.signOut();

//       setError(err.message || "Login failed. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-16 sm:px-6 lg:px-8">
//       <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
//         <div className="mb-8 text-center">
//           <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#022969] text-white">
//             <Lock size={24} />
//           </div>

//           <h1 className="mt-4 text-2xl font-semibold text-slate-900">
//             Admin Sign In
//           </h1>

//           <p className="mt-2 text-sm text-slate-600">
//             Secure access to the Man O' War Nigeria Ogun State Command portal.
//           </p>
//         </div>

//         {error && (
//           <div
//             role="alert"
//             className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
//           >
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="space-y-4">
//           <label className="flex items-center gap-3 rounded-2xl border border-slate-300 px-3 py-3 text-sm text-slate-700">
//             <Mail size={16} className="text-slate-400" />
//             <input
//               type="email"
//               value={form.email}
//               onChange={(event) =>
//                 setForm({ ...form, email: event.target.value })
//               }
//               placeholder="Email address"
//               autoComplete="username"
//               className="w-full border-0 outline-none"
//               required
//             />
//           </label>

//           <label className="flex items-center gap-3 rounded-2xl border border-slate-300 px-3 py-3 text-sm text-slate-700">
//             <Lock size={16} className="text-slate-400" />
//             <input
//               type="password"
//               value={form.password}
//               onChange={(event) =>
//                 setForm({ ...form, password: event.target.value })
//               }
//               placeholder="Password"
//               autoComplete="current-password"
//               className="w-full border-0 outline-none"
//               required
//             />
//           </label>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
//           >
//             {loading ? "Signing in..." : "Login"}
//           </button>
//         </form>
//       </div>
//     </main>
//   );
// };

// export default AdminLoginPage;
