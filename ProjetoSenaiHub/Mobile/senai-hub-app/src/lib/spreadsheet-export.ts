import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';

export type SpreadsheetRow = Record<string, string | number | boolean | null | undefined>;

export function buildSpreadsheetData(rows: SpreadsheetRow[]): SheetData {
  const dataRows = rows.length ? rows : [{ mensagem: 'Nenhum dado encontrado.' }];
  const columns = Array.from(new Set(dataRows.flatMap((row) => Object.keys(row))));

  return [
    columns.map((column) => ({
      value: column,
      type: String,
      fontWeight: 'bold',
      textColor: '#FFFFFF',
      backgroundColor: '#0B2F4F',
    })),
    ...dataRows.map((row) =>
      columns.map((column) => {
        const value = row[column];
        if (typeof value === 'number') return { value, type: Number };
        if (typeof value === 'boolean') return { value, type: Boolean };
        return { value: value == null ? '' : String(value), type: String };
      })
    ),
  ];
}

export function createSpreadsheetBlob(rows: SpreadsheetRow[]) {
  return writeXlsxFile(buildSpreadsheetData(rows), {
    sheet: 'Dados',
    stickyRowsCount: 1,
  }).toBlob();
}
