import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the index at the GitHub Pages repository subpath", () => {
    const history = createMemoryHistory({
      initialEntries: ["/rei-do-caos-cartas-insanas/"],
    });
    const router = createRouter({
      routeTree,
      history,
      basepath: "/rei-do-caos-cartas-insanas",
      context: { queryClient: new QueryClient() },
    });

    const location = router.parseLocation(history.location);
    const matches = router.matchRoutes(location);

    expect(location.pathname).toBe("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
