import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./Confirm";
import { KpiStrip } from "./Kpi";
import { Modal } from "./Modal";
import { Steps } from "./Steps";
import { CategoryCell, PersonCell, Table, Tr } from "./Table";

describe("Modal", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <Modal open={false} onClose={vi.fn()} title="Tiêu đề">
        x
      </Modal>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("closes on Escape and on the close button", async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Tiêu đề" eyebrow="Mắt" note="ghi chú" actions={<button>OK</button>}>
        thân
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("ghi chú")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("ConfirmDialog", () => {
  it("confirms or cancels", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog title="Xóa" body={["Chắc chắn?"]} confirmLabel="Xóa nhiệm vụ" danger onConfirm={onConfirm} onClose={onClose} />);
    expect(screen.getByText("Chắc chắn?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Xóa nhiệm vụ" }));
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("KpiStrip", () => {
  it("renders values, progress and click targets", async () => {
    const onClick = vi.fn();
    render(
      <KpiStrip
        items={[
          { label: "Đã duyệt", value: 5, of: " / 8", percent: 62, sub: "hôm nay", tone: "green" },
          { label: "Chờ", value: 3, onClick },
        ]}
      />,
    );
    expect(screen.getByText("/ 8")).toBeInTheDocument();
    expect(screen.getByText("hôm nay")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Chờ/ }));
    expect(onClick).toHaveBeenCalled();
  });
});

describe("Steps", () => {
  it("marks earlier steps done and the current one on", () => {
    render(<Steps steps={["Một", "Hai", "Ba"]} current={1} />);
    expect(screen.getByText("Một")).toHaveClass("done");
    expect(screen.getByText("Hai")).toHaveClass("on");
    expect(screen.getByText("Ba")).not.toHaveClass("on", "done");
  });
});

describe("Table helpers", () => {
  it("renders table, rows and the person / category cells", () => {
    render(
      <Table minWidth={400}>
        <tbody>
          <Tr hover sub>
            <td>
              <PersonCell initials="NV" name="Nguyễn Văn" meta="CLB A" />
            </td>
            <td>
              <CategoryCell tag="62" name="Nam 62 kg" meta="Newaza" />
            </td>
          </Tr>
        </tbody>
      </Table>,
    );
    expect(screen.getByText("Nguyễn Văn")).toBeInTheDocument();
    expect(screen.getByText("NV")).toBeInTheDocument();
    expect(screen.getByText("Nam 62 kg")).toBeInTheDocument();
    expect(screen.getByRole("row")).toHaveClass("hov", "sub");
  });
});
