"use client";

import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, Table } from "@/components/ui";
import { useLiveCore } from "../hooks";
import { CORNERS, CORNER_SHORT, CRITERIA, JUDGE_POSITIONS, judgePoints, technical, type JudgeScore } from "../model";
import { CornerCard } from "./CornerCard";
import { FINISH_LABEL } from "./ScoreSystemModals";

function ScoreTable({ score }: { score?: JudgeScore }) {
  const points = score && judgePoints(score);
  // Giữ thứ tự chọn kết quả cũ nếu gặp phiếu có đánh dấu cả hai góc.
  const finish = score?.blue.fin ? `Xanh · ${FINISH_LABEL[score.blue.fin]}` : score?.red.fin ? `Đỏ · ${FINISH_LABEL[score.red.fin]}` : "–";

  return (
    <Table className="hb-tbl">
      <thead>
        <tr>
          <th scope="col">Tiêu chí</th>
          {CORNERS.map((corner) => <th key={corner} scope="col" className={`r c-${corner}`}>{CORNER_SHORT[corner]}</th>)}
        </tr>
      </thead>
      <tbody>
        {CRITERIA.map(([label, key]) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            {CORNERS.map((corner) => <td key={corner} className="r">{score?.[corner][key] ?? "–"}</td>)}
          </tr>
        ))}
        <tr>
          <th scope="row">Điểm kỹ thuật</th>
          {CORNERS.map((corner) => <td key={corner} className="r">{score ? technical(score[corner]) : "–"}</td>)}
        </tr>
        <tr>
          <th scope="row">Điểm thắng</th>
          {CORNERS.map((corner) => <td key={corner} className={`r num c-${corner}`}>{points?.[corner] ?? "–"}</td>)}
        </tr>
        <tr><th scope="row">Kết thúc sớm</th><td colSpan={2} className="r">{finish}</td></tr>
      </tbody>
    </Table>
  );
}

/** Giám sát phiếu đang chấm và các hiệp đã duyệt; thao tác chốt điểm nằm ở Bàn điều khiển. */
export function HeadJudgeView() {
  const c = useLiveCore();
  const { l } = c;
  const round = l.rounds[c.scoringKey];
  const seated = l.judges.filter((j) => j.name || round?.[j.pos]);
  const approvedRounds = Object.keys(l.rounds)
    .filter((key) => JUDGE_POSITIONS.some((j) => l.rounds[key][j]?.state === "approved"))
    .reverse();
  const ready = !c.gate.loading && !c.gate.error && c.match;

  return (
    <>
      <PageHeader
        eyebrow="Vận hành · Trọng tài chính"
        title="Giám sát"
        subtitle={ready ? [c.slot, `Trận ${c.bout}`, c.category].filter(Boolean).join(" · ") : "Theo dõi điểm của các giám định theo từng hiệp."}
        actions={<Button href="/headjudge/scoreSystem" icon="monitor">Bàn điều khiển</Button>}
      />
      {c.gate.error ? (
        <ErrorState what="trận trên sàn" onRetry={c.gate.retry} />
      ) : c.gate.loading ? (
        <Card><LoadingState label="Đang tải trận trên sàn…" /></Card>
      ) : !ready ? (
        <Card>
          <EmptyState title="Chưa mở trận">
            Chọn sàn và mở trận để theo dõi điểm.
            <Button href="/headjudge/tournaments" icon="calendar">Chọn sàn</Button>
          </EmptyState>
        </Card>
      ) : (
        <>
          <Card className="hb-current">
            <CardHeader title={c.scoringLabel} actions={<Badge tone={l.ended ? "neutral" : "live"}>{l.ended ? "Đã kết thúc" : "Đang theo dõi"}</Badge>} />
            <CardBody>
              <div className="hj-corners is-pair">
                {CORNERS.map((corner) => <CornerCard key={corner} corner={corner} name={c[corner].name} unit={c[corner].unit} />)}
              </div>
              {seated.length === 0 ? (
                <EmptyState title="Chưa có giám định nào kết nối">Ghép giám định tại Bàn điều khiển để bắt đầu nhận điểm.</EmptyState>
              ) : (
                <div className="hb-grid">
                  {seated.map((judge) => {
                    const score = round?.[judge.pos];
                    const status = score?.state === "approved" ? <Badge tone="ok">Đã duyệt</Badge>
                      : score?.state === "sent" ? <Badge tone="pending">Chờ duyệt</Badge>
                      : score?.state === "skipped" ? <Badge>Bỏ qua</Badge>
                      : !judge.online ? <Badge>Ngoại tuyến</Badge>
                      : score?.state === "scoring" ? <Badge tone="live">Đang chấm</Badge>
                      : <Badge tone="outline">Đã kết nối</Badge>;
                    return (
                      <article key={judge.pos} className="hb-sheet">
                        <CardHeader level="h3" title={`Giám định ${judge.pos}${judge.name ? ` · ${judge.name}` : ""}`} actions={status} />
                        <ScoreTable score={score} />
                      </article>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>
          {approvedRounds.map((key) => (
            <Card key={key}>
              <CardHeader title={key === "OT" ? "Hiệp phụ" : `Hiệp ${key}`} actions={<Badge tone="ok">Đã duyệt</Badge>} />
              <CardBody className="hb-grid">
                {JUDGE_POSITIONS.map((pos) => {
                  const score = l.rounds[key][pos];
                  return score?.state === "approved" && (
                    <article key={pos} className="hb-sheet">
                      <CardHeader level="h3" title={`Giám định ${pos}`} />
                      <ScoreTable score={score} />
                    </article>
                  );
                })}
              </CardBody>
            </Card>
          ))}
        </>
      )}
    </>
  );
}
