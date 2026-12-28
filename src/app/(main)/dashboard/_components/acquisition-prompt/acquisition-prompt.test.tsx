import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import { TRPCReactProvider } from "@/trpc/react";

import { AcquisitionChips, holdDashboardCard } from "./acquisition-chips";
import { AcquisitionPromptCard } from "./acquisition-prompt-card";
import { useFirstLinkAcquisition } from "./use-first-link-acquisition";

import type { CreatedLink } from "../links/link-ready-dialog";
import type { ReactNode } from "react";
import type { Root } from "react-dom/client";

const FIRST_LINK: CreatedLink = {
  alias: "abc123",
  domain: "ishortn.ink",
  isFirstLink: true,
  askAcquisition: true,
};

let container: HTMLDivElement;
let root: Root;
let fetchSpy: ReturnType<typeof spyOn<Window, "fetch">>;

beforeAll(() => {
  GlobalRegistrator.register();
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
});

afterAll(async () => {
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  await GlobalRegistrator.unregister();
});

beforeEach(() => {
  // No server here: requests stay pending, and the test reads which procedures were called.
  fetchSpy = spyOn(window, "fetch").mockImplementation(() => new Promise<Response>(() => {}));
  holdDashboardCard(false);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  fetchSpy.mockRestore();
});

const render = (node: ReactNode) =>
  act(() => root.render(<TRPCReactProvider>{node}</TRPCReactProvider>));

const calledProcedures = () =>
  fetchSpy.mock.calls.map(([input]) => {
    // SAFETY: tRPC's links call fetch with a URL string.
    const url = input as string;
    return url.split("/api/trpc/")[1]?.split("?")[0] ?? url;
  });

const button = (name: string) => {
  const found = [...container.querySelectorAll("button")].find(
    (element) => element.textContent?.trim() === name,
  );
  if (!found) throw new Error(`no "${name}" button`);
  return found;
};

// Async so the request a click starts reaches fetch before the test reads it.
const click = (name: string) =>
  act(async () => {
    button(name).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

/**
 * The link-ready dialog's question, wired the way LinkReadyDialog wires it ("Done" stands for every
 * way of closing the dialog). Radix portals don't mount in this test DOM once another test file has
 * loaded Radix without one, so the dialog itself isn't rendered.
 */
function LinkReadyQuestion({ link }: { link: CreatedLink | null }) {
  const acquisition = useFirstLinkAcquisition(link, link);
  if (!link) return null;
  return (
    <div>
      {acquisition.show && (
        <div>
          <p id="link-ready-acquisition-title">How did you find iShortn?</p>
          {acquisition.asking && (
            <button type="button" onClick={acquisition.skip}>
              Skip
            </button>
          )}
          <AcquisitionChips
            source="first_link"
            plan="free"
            labelledBy="link-ready-acquisition-title"
            onAnsweredChange={acquisition.setAnswered}
          />
        </div>
      )}
      <button type="button" onClick={acquisition.close}>
        Done
      </button>
    </div>
  );
}

// The first-link screen, then the dashboard that follows it in the same session.
function FirstLinkThenDashboard({
  link,
  dashboard,
}: {
  link: CreatedLink | null;
  dashboard: boolean;
}) {
  return (
    <>
      <LinkReadyQuestion link={link} />
      {dashboard && <AcquisitionPromptCard plan="free" />}
    </>
  );
}

const questionShown = () => container.querySelector("#link-ready-acquisition-title") !== null;
const cardShown = () => container.querySelector("#acquisition-prompt-title") !== null;

describe("first-link acquisition question", () => {
  test("closing the dialog without an answer doesn't dismiss, and the dashboard card asks", async () => {
    render(<FirstLinkThenDashboard link={FIRST_LINK} dashboard={false} />);
    expect(questionShown()).toBe(true);

    await click("Done");
    render(<FirstLinkThenDashboard link={null} dashboard />);

    expect(calledProcedures()).not.toContain("audienceFeedback.dismissAcquisition");
    expect(cardShown()).toBe(true);
  });

  test("a card that mounts while the dialog asks waits for the next visit", async () => {
    render(<FirstLinkThenDashboard link={FIRST_LINK} dashboard={false} />);
    // The dashboard refreshes with the new link while the dialog is still open.
    render(<FirstLinkThenDashboard link={FIRST_LINK} dashboard />);
    expect(cardShown()).toBe(false);

    await click("Done");
    render(<FirstLinkThenDashboard link={null} dashboard />);
    expect(cardShown()).toBe(false);

    // Next dashboard visit.
    render(<FirstLinkThenDashboard link={null} dashboard={false} />);
    render(<FirstLinkThenDashboard link={null} dashboard />);
    expect(cardShown()).toBe(true);
  });

  test("a chip in the dialog saves the answer and the card doesn't ask", async () => {
    render(<FirstLinkThenDashboard link={FIRST_LINK} dashboard={false} />);
    await click("Google or another search engine");
    expect(calledProcedures()).toContain("audienceFeedback.submitAcquisition");

    await click("Done");
    render(<FirstLinkThenDashboard link={null} dashboard />);

    expect(calledProcedures()).not.toContain("audienceFeedback.dismissAcquisition");
    expect(cardShown()).toBe(false);
  });

  test("Skip in the dialog dismisses the question", async () => {
    render(<FirstLinkThenDashboard link={FIRST_LINK} dashboard={false} />);
    await click("Skip");
    expect(calledProcedures()).toContain("audienceFeedback.dismissAcquisition");
    expect(questionShown()).toBe(false);
  });

  test("closing the dashboard card dismisses the question", async () => {
    render(<AcquisitionPromptCard plan="free" />);
    expect(cardShown()).toBe(true);

    await click("Skip");
    expect(calledProcedures()).toContain("audienceFeedback.dismissAcquisition");
  });
});
