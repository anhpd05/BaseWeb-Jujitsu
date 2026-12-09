import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";
import { Pager, usePagination } from "./Pager";
import { Tabs } from "./Tabs";

describe("Button", () => {
  it("calls onClick and blocks it while loading", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Button onClick={onClick}>Lưu</Button>);
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} loading>
        Lưu
      </Button>,
    );
    expect(screen.getByText("Đang xử lý…")).toBeInTheDocument();
  });
});

describe("Badge", () => {
  it("applies the tone class", () => {
    render(<Badge tone="ok">Đã duyệt</Badge>);
    expect(screen.getByText("Đã duyệt")).toHaveClass("badge", "b-ok");
  });
});

describe("Card compound", () => {
  it("renders Header, Body and Footer as parts of Card", () => {
    render(
      <Card>
        <Card.Header title="Tiêu đề" count={3} />
        <Card.Body>Nội dung</Card.Body>
        <Card.Footer>Chân</Card.Footer>
      </Card>,
    );
    expect(screen.getByText("Tiêu đề")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Nội dung")).toHaveClass("card-b");
    expect(screen.getByText("Chân")).toHaveClass("card-f");
  });
});

describe("Tabs", () => {
  it("marks the active tab and reports a change", async () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { value: "a", label: "Một", count: 2 },
          { value: "b", label: "Hai" },
        ]}
        value="a"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("tab", { name: /Một/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Hai" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});

describe("usePagination + Pager", () => {
  it("pages through rows and clamps at both ends", () => {
    const { result } = renderHook(() => usePagination([1, 2, 3, 4, 5], 2));
    expect(result.current.rows).toEqual([1, 2]);
    expect(result.current.pages).toBe(3);
    act(() => result.current.next());
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current.rows).toEqual([5]);
    act(() => result.current.prev());
    expect(result.current.page).toBe(1);
  });

  it("hides the pager when everything fits on one page", () => {
    const { result } = renderHook(() => usePagination([1, 2], 5));
    const { container } = render(<Pager p={result.current} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the range label", () => {
    const { result } = renderHook(() => usePagination([1, 2, 3, 4, 5], 2));
    render(<Pager p={result.current} />);
    expect(screen.getByText("1–2 / 5")).toBeInTheDocument();
  });
});
