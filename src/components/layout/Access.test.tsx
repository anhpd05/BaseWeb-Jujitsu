import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMS } from "@/lib/permissions";
import { Access } from "./Access";
import { withAccess } from "./withAccess";

const auth = vi.hoisted(() => ({ can: true, isSuper: false }));
vi.mock("@/context/AuthContext", () => ({ useCan: () => auth.can, useIsSuperAdmin: () => auth.isSuper }));
vi.mock("./PageStates", () => ({ PageForbidden: () => <div>403</div> }));

beforeEach(() => {
  auth.can = true;
  auth.isSuper = false;
});

describe("Access", () => {
  it("renders children when the account has the permission", () => {
    render(<Access perm={PERMS.MISSIONS_LIST}>nội dung</Access>);
    expect(screen.getByText("nội dung")).toBeInTheDocument();
  });

  it("shows the 403 screen, or nothing with hide, without the permission", () => {
    auth.can = false;
    const { rerender, container } = render(<Access perm={PERMS.MISSIONS_LIST}>nội dung</Access>);
    expect(screen.getByText("403")).toBeInTheDocument();
    rerender(
      <Access perm={PERMS.MISSIONS_LIST} hide>
        nội dung
      </Access>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("superOnly follows the super-admin flag", () => {
    auth.can = true;
    render(<Access superOnly>chỉ super</Access>);
    expect(screen.getByText("403")).toBeInTheDocument();
  });

  it("supports render props", () => {
    auth.can = false;
    render(<Access perm={PERMS.MISSIONS_LIST}>{(allowed) => <button disabled={!allowed}>Sửa</button>}</Access>);
    expect(screen.getByRole("button", { name: "Sửa" })).toBeDisabled();
  });
});

describe("withAccess", () => {
  it("wraps a screen and passes props through", () => {
    const Screen = ({ name }: { name: string }) => <p>Xin chào {name}</p>;
    const Guarded = withAccess(Screen, PERMS.MISSIONS_LIST);
    const { rerender } = render(<Guarded name="Tú" />);
    expect(screen.getByText("Xin chào Tú")).toBeInTheDocument();
    auth.can = false;
    rerender(<Guarded name="Tú" />);
    expect(screen.getByText("403")).toBeInTheDocument();
    expect(Guarded.displayName).toBe("withAccess(Screen)");
  });
});
