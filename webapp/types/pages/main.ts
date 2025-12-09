export interface FieldValueHelpItem {
  FieldKey: string;
  FieldValue: string;
  FieldName: string;
}

export interface DanhSachToTrinhItem {
  CreatedAt: Date;
  Reason: string;
  RequestId: string;
  CreatedBy: string;
  DanhSachToTrinhID: string;
  MaToTrinh: string;
  StartDate: string;
  EndDate: string;
  Status: string;
  LoaiToTrinh: string;
}