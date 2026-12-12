import { CORNER_LABEL, type Corner } from "../model";

// Thẻ góc: nhãn "Góc đỏ"/"Góc xanh", tên võ sĩ và đơn vị, vạch màu theo góc. Dùng chung ở thẻ sàn, hộp vào chấm, bàn điều khiển.
export function CornerCard({ corner, name, unit }: { corner: Corner; name: string; unit?: string }) {
  return (
    <div className={`hj-corner is-${corner}`}>
      <small>{CORNER_LABEL[corner]}</small>
      <b>{name}</b>
      {unit && <span>{unit}</span>}
    </div>
  );
}
