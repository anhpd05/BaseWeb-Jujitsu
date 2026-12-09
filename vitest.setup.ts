import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Gỡ cây React sau mỗi test để DOM không rò sang test sau.
afterEach(cleanup);
