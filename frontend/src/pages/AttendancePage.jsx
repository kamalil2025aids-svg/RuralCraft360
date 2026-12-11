import React, { useEffect, useState } from 'react';
import { CalendarCheck, Check, X, Clock } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AttendancePage() {
  const { user } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [artisans, setArtisans] = useState([]);
  const [dailyRecords, setDailyRecords] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const canEdit = ['admin', 'production_manager'].includes(user?.role);

  const load = async () => {
    setLoading(true);
    try {
      const [artList, dailyRes, monthlyRes] = await Promise.all([
        apiRequest('/artisans'),
        apiRequest(`/attendance?date=${date}`),
        apiRequest(`/attendance?month=${month}`),
      ]);
      setArtisans(artList);
      setDailyRecords(dailyRes.records || []);
      setMonthlyReport(monthlyRes.monthlyReport || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [date, month]);

  const markAttendance = async (artisanId, status) => {
    await apiRequest('/attendance', {
      method: 'POST',
      body: JSON.stringify({
        artisanId,
        date,
        status,
        hoursWorked: status === 'present' ? 8 : status === 'half_day' ? 4 : 0,
      }),
    });
    setNotice(`Attendance marked (${status.replace('_', ' ')}) for ${date}`);
    setTimeout(() => setNotice(''), 3000);
    load();
  };

  const getStatusForArtisan = (artisanId) => {
    return dailyRecords.find((r) => r.artisan?._id === artisanId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Artisan Attendance & Work Hours
          </h1>
          <p className="text-sm text-[#6B7280]">
            Daily workshop attendance register and aggregated monthly work-hour report
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#374151]">Date:</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="earthy-input w-auto"
          />
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          {notice}
        </div>
      )}

      <div className="earthy-card overflow-x-auto">
        <div className="border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <CalendarCheck className="h-4 w-4 text-[#0F766E]" /> Daily Attendance ({date})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Artisan</th>
              <th className="px-4 py-3">Village</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Hours</th>
              {canEdit && <th className="px-4 py-3 text-right">Mark Attendance</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[#6B7280]">
                  Loading attendance...
                </td>
              </tr>
            ) : (
              artisans.map((art) => {
                const rec = getStatusForArtisan(art._id);
                return (
                  <tr key={art._id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3 font-medium text-[#111827]">
                      {art.name}{' '}
                      <span className="text-xs text-[#6B7280]">({art.artisanId})</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">{art.village}</td>
                    <td className="px-4 py-3">
                      {rec ? (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            rec.status === 'present'
                              ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                              : rec.status === 'half_day'
                              ? 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                              : 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                          }`}
                        >
                          {rec.status.replace('_', ' ')}
                        </span>
                      ) : (
                        <span className="text-xs text-[#9CA3AF]">Not marked</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#111827]">
                      {rec ? `${rec.hoursWorked} hrs` : '—'}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => markAttendance(art._id, 'present')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
                          >
                            <Check className="h-3.5 w-3.5" /> Present
                          </button>
                          <button
                            type="button"
                            onClick={() => markAttendance(art._id, 'half_day')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
                          >
                            <Clock className="h-3.5 w-3.5" /> Half
                          </button>
                          <button
                            type="button"
                            onClick={() => markAttendance(art._id, 'absent')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                          >
                            <X className="h-3.5 w-3.5" /> Absent
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="earthy-card overflow-x-auto">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
          <h2 className="text-sm font-semibold text-[#111827]">Monthly Attendance Report</h2>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="earthy-input w-auto py-1 text-xs"
          />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Artisan</th>
              <th className="px-4 py-3">Village</th>
              <th className="px-4 py-3">Present Days</th>
              <th className="px-4 py-3">Half Days</th>
              <th className="px-4 py-3">Absent Days</th>
              <th className="px-4 py-3">Total Work Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {monthlyReport.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-[#6B7280]">
                  No attendance records for {month}.
                </td>
              </tr>
            ) : (
              monthlyReport.map((row) => (
                <tr key={row.artisanId}>
                  <td className="px-4 py-3 font-medium text-[#111827]">
                    {row.name} ({row.artisanId})
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">{row.village}</td>
                  <td className="px-4 py-3 font-semibold text-[#047857]">{row.present}</td>
                  <td className="px-4 py-3 text-[#B45309]">{row.halfDay}</td>
                  <td className="px-4 py-3 text-[#DC2626]">{row.absent}</td>
                  <td className="px-4 py-3 font-bold text-[#111827]">{row.totalHours} hrs</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
