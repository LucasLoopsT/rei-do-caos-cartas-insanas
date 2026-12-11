import { createServerFn } from "@tanstack/react-start";
import { createInput, joinInput, auth, actionInput } from "./game-api";

export const listDeckInfo = createServerFn({ method: "GET" }).handler(async () => {
  const service = await import("./game-service.server");
  return service.listDeckInfo();
});

export const createRoom = createServerFn({ method: "POST" })
  .inputValidator((d) => createInput.parse(d))
  .handler(async ({ data }) => {
    const service = await import("./game-service.server");
    return service.createRoom(data);
  });

export const joinRoom = createServerFn({ method: "POST" })
  .inputValidator((d) => joinInput.parse(d))
  .handler(async ({ data }) => {
    const service = await import("./game-service.server");
    return service.joinRoom(data);
  });

export const getView = createServerFn({ method: "POST" })
  .inputValidator((d) => auth.parse(d))
  .handler(async ({ data }) => {
    const service = await import("./game-service.server");
    return service.getView(data);
  });

export const doAction = createServerFn({ method: "POST" })
  .inputValidator((d) => actionInput.parse(d))
  .handler(async ({ data }) => {
    const service = await import("./game-service.server");
    return service.doAction(data);
  });
