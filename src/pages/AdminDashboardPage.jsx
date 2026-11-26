import { useCallback, useEffect, useState } from "react";
import {
  Users,
  BadgeCheck,
  Hourglass,
  AlertCircle,
  Activity,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import api from "../lib/api";

const DashboardCard = ({ title, value, icon: Icon, tone }) => (
  <div className="h-full rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex h-full flex-col justify-between">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-500">
          {title}
        </p>
        <p className="mt-3 text-3xl font-semibold text-slate-900">
          {value}
        </p>
      </div>

      <div className={`mt-6 self-start rounded-2xl p-3 ${tone}`}>
        <Icon size={20} />
      </div>
    </div>
  </div>
);

const STATUS_COLORS = {
  Approved: "#059669",
  Pending: "#f59e0b",
  Rejected: "#ef4444",
};

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, membersResponse] = await Promise.all([
        api.get("/stats"),
        api.get("/members"),
      ]);

      setStats(statsResponse.data);
      setMembers(membersResponse.data);
    } catch (loadError) {
      console.error("Could not load dashboard data:", loadError);
      setError(
        loadError.response?.data?.message ||
          "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const recentMembers = members.slice(0, 6);
  const pieData = stats
    ? [
        { name: "Approved", value: stats.approved },
        { name: "Pending", value: stats.pending },
        { name: "Rejected", value: stats.rejected },
      ]
    : [];
  const barData = [...recentMembers].reverse().map((member) => ({
    name: `${member.firstName || ""} ${member.surname || ""}`.trim(),
    count: 1,
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#022969]">
          Dashboard Overview
        </p>

        <h2 className="mt-2 text-2xl font-semibold text-slate-900">
          Membership Dashboard
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Live membership data from the Man O' War Nigeria Ogun State Command
          database.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <DashboardCard
          title="Total Members"
          value={loading ? "..." : stats?.total ?? "--"}
          icon={Users}
          tone="bg-slate-900 text-white"
        />

        <DashboardCard
          title="Pending"
          value={loading ? "..." : stats?.pending ?? "--"}
          icon={Hourglass}
          tone="bg-amber-100 text-amber-700"
        />

        <DashboardCard
          title="Approved"
          value={loading ? "..." : stats?.approved ?? "--"}
          icon={BadgeCheck}
          tone="bg-emerald-100 text-emerald-700"
        />

        <DashboardCard
          title="Rejected"
          value={loading ? "..." : stats?.rejected ?? "--"}
          icon={AlertCircle}
          tone="bg-rose-100 text-rose-700"
        />

        <DashboardCard
          title="Active"
          value={loading ? "..." : stats?.active ?? "--"}
          icon={Activity}
          tone="bg-sky-100 text-sky-700"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Registration Status
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Distribution of registrations in Supabase.
          </p>

          <div className="mt-6 h-72">
            {loading ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading registration data...
              </p>
            ) : stats ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={65}
                    outerRadius={100}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[entry.name]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                Registration data is unavailable.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Recent Registrations
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Six most recent member submissions.
          </p>

          <div className="mt-6 h-72">
            {loading ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading registrations...
              </p>
            ) : recentMembers.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 35 }}
                >
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={65}
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis allowDecimals={false} />

                  <Tooltip formatter={(value) => [value, "Registrations"]} />

                  <Bar
                    dataKey="count"
                    name="Registrations"
                    fill="#f59e0b"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                No registrations yet.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900">
            Latest Members
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            The six most recently registered members.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Member</th>
                <th className="px-6 py-4 font-semibold">Membership No.</th>
                <th className="px-6 py-4 font-semibold">Date Submitted</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-slate-500">
                    Loading members...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-rose-700">
                    Dashboard member data is unavailable.
                  </td>
                </tr>
              ) : recentMembers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-slate-500">
                    No members have registered yet.
                  </td>
                </tr>
              ) : recentMembers.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">
                      {member.firstName} {member.surname}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {member.email}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-slate-700">
                    {member.membershipNumber}
                  </td>

                  <td className="px-6 py-4 text-slate-700">
                    {member.createdAt
                      ? new Date(member.createdAt).toLocaleDateString()
                      : "N/A"}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        member.registrationStatus === "Approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : member.registrationStatus === "Rejected"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {member.registrationStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboardPage;