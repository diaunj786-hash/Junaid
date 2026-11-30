import * as XLSX from 'xlsx';
import { AuditLogItem, DiaryEntry, Visit, WorkerLiveStatus } from '../types';
import { formatPKR, formatPKT, normalizePhone } from './formatters';

export function exportVisitsToExcel(visits: Visit[], fileName = 'PTCL_Visits_Report.xlsx'): void {
  const data = visits.map((v) => ({
    'Reference No': v.reference_no,
    'Date & Time (PKT)': formatPKT(v.created_at),
    'Salesman': v.salesman_name || 'N/A',
    'Customer Name': v.customer_name,
    'Phone': v.customer_phone,
    'Address': v.customer_address,
    'Area': v.area,
    'Service': v.service_type,
    'Outcome': v.outcome,
    'Trust Score': v.trust_score,
    'Trust Label': v.trust_label,
    'Fraud Reasons': v.fraud_reasons.map((r) => r.title).join('; ') || 'None',
    'Review Status': v.status,
    'GPS Coordinates': `${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}`,
    'Accuracy (m)': Math.round(v.accuracy),
    'Mocked GPS': v.is_mocked ? 'YES' : 'NO',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Visits');
  XLSX.writeFile(workbook, fileName);
}

export function exportDiaryToExcel(entries: DiaryEntry[], fileName = 'PTCL_Salesman_Diary.xlsx'): void {
  const data = entries.map((d) => ({
    'Customer Name': d.customer_name,
    'Phone': d.phone,
    'Bill Month': d.bill_month,
    'Amount (PKR)': d.amount_pkr,
    'Formatted Amount': formatPKR(d.amount_pkr),
    'Follow-up Date': d.follow_up_date || 'N/A',
    'Status': d.is_completed ? 'Completed' : 'Pending',
    'Notes': d.notes || '',
    'Logged At (PKT)': formatPKT(d.created_at),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customer Diary');
  XLSX.writeFile(workbook, fileName);
}

export function exportPerformanceToExcel(stats: WorkerLiveStatus[], fileName = 'PTCL_Team_Performance.xlsx'): void {
  const data = stats.map((s) => ({
    'Salesman Name': s.profile.full_name,
    'Phone': s.profile.phone,
    'Team': s.profile.team_name || 'Unassigned',
    'Current Status': s.status,
    'Clocked In At': s.shift ? formatPKT(s.shift.clock_in_at) : 'Not Clocked In',
    'Today Visits': s.todayVisitsCount,
    'Distance Walked (km)': (s.shift ? s.shift.distance_meters / 1000 : 0).toFixed(2),
    'Last Ping (PKT)': s.lastPoint ? formatPKT(s.lastPoint.recorded_at) : 'No Data',
    'Battery': s.lastPoint?.battery_level != null ? `${Math.round(s.lastPoint.battery_level * 100)}%` : 'N/A',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Performance');
  XLSX.writeFile(workbook, fileName);
}

export function exportAuditLogsToExcel(logs: AuditLogItem[], fileName = 'PTCL_Audit_Log.xlsx'): void {
  const data = logs.map((l) => ({
    'Timestamp (PKT)': formatPKT(l.created_at, true),
    'Actor': l.actor_name || 'System',
    'Role': l.actor_role,
    'Action': l.action,
    'Entity': l.entity_type,
    'Entity ID': l.entity_id || 'N/A',
    'Details': JSON.stringify(l.details || {}),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Logs');
  XLSX.writeFile(workbook, fileName);
}

export interface DiaryImportResult {
  validEntries: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>[];
  invalidRows: { rowNumber: number; reason: string; raw: any }[];
  duplicateCount: number;
}

export async function parseDiaryFile(
  file: File,
  existingEntries: DiaryEntry[]
): Promise<DiaryImportResult> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  const validEntries: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>[] = [];
  const invalidRows: { rowNumber: number; reason: string; raw: any }[] = [];
  let duplicateCount = 0;

  const existingKeySet = new Set(
    existingEntries.map((e) => `${normalizePhone(e.phone)}_${e.bill_month?.toLowerCase().trim()}`)
  );

  rows.forEach((row, index) => {
    const rowNum = index + 2; // header is row 1
    const name = String(row['Customer Name'] || row['name'] || row['Customer'] || '').trim();
    const rawPhone = String(row['Phone'] || row['phone'] || row['Mobile'] || '').trim();
    const phone = normalizePhone(rawPhone);
    const month = String(row['Bill Month'] || row['month'] || row['Month'] || 'Current Month').trim();
    const amount = Number(row['Amount (PKR)'] || row['amount'] || row['Amount'] || 0) || 0;
    const notes = String(row['Notes'] || row['notes'] || '').trim();
    const followUp = String(row['Follow-up Date'] || row['follow_up_date'] || '').trim();

    if (!name) {
      invalidRows.push({ rowNumber: rowNum, reason: 'Missing Customer Name', raw: row });
      return;
    }

    if (!phone || phone.length < 11) {
      invalidRows.push({ rowNumber: rowNum, reason: 'Invalid or missing phone number', raw: row });
      return;
    }

    const dedupeKey = `${phone}_${month.toLowerCase().trim()}`;
    if (existingKeySet.has(dedupeKey)) {
      duplicateCount++;
      // Skip duplicate
      return;
    }

    existingKeySet.add(dedupeKey);
    validEntries.push({
      customer_name: name,
      phone,
      bill_month: month,
      amount_pkr: amount,
      notes,
      follow_up_date: followUp || undefined,
      is_completed: false,
    });
  });

  return {
    validEntries,
    invalidRows,
    duplicateCount,
  };
}
