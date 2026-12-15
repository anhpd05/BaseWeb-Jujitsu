"use client";

import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, Table } from "@/components/ui";
import { useLiveCore } from "../hooks";
import { CORNERS, CRITERIA, JUDGE_POSITIONS, judgePoints, matLabel, technical, type JudgeScore } from "../model";
import { CornerCard } from "./CornerCard";
import { FINISH_LABEL } from "./ScoreSystemModals";

function ScoreTable({ score }: { score?: JudgeScore }) {
  const points = score && judgePoints(score);
  // Giữ thứ tự chọn kết quả cũ nếu gặp phiếu có đánh dấu cả hai góc.
  const finish = score?.blue.fin ? `BLUE · ${FINISH_LABEL[score.blue.fin]}` : score?.red.fin ? `RED · ${FINISH_LABEL[score.red.fin]}` : "–";

  return (
    <Table className="hb-tbl">
      <thead>
        <tr>
          <th scope="col">Criteria</th>
          {CORNERS.map((corner) => <th key={corner} scope="col" className={`r c-${corner}`}>{corner.toUpperCase()}</th>)}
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
          <th scope="row">TECHNICAL SCORE</th>
          {CORNERS.map((corner) => <td key={corner} className="r">{score ? technical(score[corner]) : "–"}</td>)}
        </tr>
        <tr>
          <th scope="row">WINNING SCORE</th>
          {CORNERS.map((corner) => <td key={corner} className={`r num c-${corner}`}>{points?.[corner] ?? "–"}</td>)}
        </tr>
        <tr><th scope="row">FINISHES</th><td colSpan={2} className="r">{finish}</td></tr>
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
        eyebrow="Operations · Head Judge"
        title="Head Judge Board"
        subtitle={ready ? [matLabel(c.slot), `Match ${c.bout}`, c.category].filter(Boolean).join(" · ") : "Theo dõi điểm của các giám định theo từng hiệp."}
        actions={<Button href="/headjudge/scoreSystem" icon="monitor">Score System</Button>}
      />
      {c.gate.error ? (
        <ErrorState what="trận trên sàn" onRetry={c.gate.retry} />
      ) : c.gate.loading ? (
        <Card><LoadingState label="Đang tải trận trên sàn…" /></Card>
      ) : !ready ? (
        <Card>
          <EmptyState title="Chưa mở trận">
            Bấm Select Mat rồi mở trận để theo dõi điểm.
            <Button href="/headjudge/tournaments" icon="calendar">Select Mat</Button>
          </EmptyState>
        </Card>
      ) : (
        <>
          <Card className="hb-current">
            <CardHeader title={l.ot ? "LIVE — OT" : `LIVE — ROUND ${l.round}`} actions={<Badge tone={l.ended ? "neutral" : "live"}>{l.ended ? "Đã kết thúc" : "Đang theo dõi"}</Badge>} />
            <CardBody>
              <div className="hj-corners is-pair">
                {CORNERS.map((corner) => <CornerCard key={corner} corner={corner} name={c[corner].name} unit={c[corner].unit} label={corner.toUpperCase()} />)}
              </div>
              {seated.length === 0 ? (
                <EmptyState title="Chưa có giám định nào kết nối">Ghép giám định tại Score System để bắt đầu nhận điểm.</EmptyState>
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
                        <CardHeader level="h3" title={`JUDGE ${judge.pos.slice(1)}${judge.name ? ` · ${judge.name}` : ""}`} actions={status} />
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
              <CardHeader title={key === "OT" ? "OT" : `ROUND ${key}`} actions={<Badge tone="ok">Đã duyệt</Badge>} />
              <CardBody className="hb-grid">
                {JUDGE_POSITIONS.map((pos) => {
                  const score = l.rounds[key][pos];
                  return score?.state === "approved" && (
                    <article key={pos} className="hb-sheet">
                      <CardHeader level="h3" title={`JUDGE ${pos.slice(1)}`} />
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
