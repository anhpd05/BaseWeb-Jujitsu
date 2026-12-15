import { CORNER_LABEL, type Corner } from "../model";

// Thẻ góc: nhãn góc (mặc định "Góc đỏ"/"Góc xanh", màn tiếng Anh truyền label), tên võ sĩ và đơn vị, vạch màu theo góc. Dùng chung ở thẻ sàn, hộp vào chấm, Giám sát, hộp kết thúc trận.
export function CornerCard({ corner, name, unit, label }: { corner: Corner; name: string; unit?: string; label?: string }) {
  return (
    <div className={`hj-corner is-${corner}`}>
      <small>{label ?? CORNER_LABEL[corner]}</small>
      <b>{name}</b>
      {unit && <span>{unit}</span>}
    </div>
  );
}
