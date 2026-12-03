import type { ClientMessage, Colour, Intent, PlayerView, RoomInfo, ServerMessage } from "../../protocol";

/**
 * Where this device is with its Соба:
 * - `home`: no Соба open; may create one.
 * - `loading`: a link is open and we are asking the server about it.
 * - `joining`: not seated; `room` says who is in it (it may be full or started).
 * - `seated`: joined; `view` is our view of the Соба once the server sends it.
 * - `ended`: the Домаќин ended the Соба (or it was swept); `seat` is the one we had.
 * - `missing`: there is no such Соба.
 */
export type RoomStatus = "home" | "loading" | "joining" | "seated" | "ended" | "missing";

export type RoomSnapshot = {
  status: RoomStatus;
  /**
   * Whether the socket is open: undefined while first opening it, false once it dropped or failed to open
   * (the client keeps retrying), so a page can tell a lost connection from a starting one.
   */
  online?: boolean;
  roomId?: string;
  room?: RoomInfo;
  seat?: number;
  view?: PlayerView;
  /** The server's last refusal (room errors in Macedonian, rules errors in English). */
  error?: string;
};

export type TokenStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The one thing the browser stores: the rejoin token for each Соба it sat in. */
export const tokenKey = (room: string) => `novazemja:${room}`;

export type RoomClientOptions = {
  /** The WebSocket endpoint, `ws(s)://host/ws`. */
  url: string;
  storage: TokenStore;
  /** The Соба whose link was opened, if any. */
  roomId?: string;
  /** Delay before the first reconnect; later ones wait longer, up to 5 times this. */
  retryMs?: number;
};

/**
 * The device's side of the Соба protocol over one WebSocket: rejoins with the stored token or peeks
 * when a link is opened, keeps the token, and reconnects and rejoins on its own after a dropped socket.
 * Read it with `subscribe`/`getSnapshot` (React's `useSyncExternalStore`).
 */
export class RoomClient {
  private snapshot: RoomSnapshot;
  private readonly listeners = new Set<() => void>();
  private socket?: WebSocket;
  private retries = 0;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private disposed = true;
  /** The joining request awaiting its answer: its error changes what we do next. */
  private pending?: "create" | "join" | "rejoin" | "peek";

  constructor(private readonly options: RoomClientOptions) {
    this.snapshot = { status: options.roomId ? "loading" : "home", roomId: options.roomId };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  /** Opens the socket (again after `dispose`). */
  connect() {
    this.disposed = false;
    if (!this.socket) this.openSocket();
  }

  /** Closes the socket for good, until `connect`. */
  dispose() {
    this.disposed = true;
    clearTimeout(this.retryTimer);
    this.dropSocket();
    this.update({ online: undefined });
  }

  /** Switches to the Соба of a newly opened link, or to the home page. */
  open(roomId: string | undefined) {
    if (roomId === this.snapshot.roomId && this.snapshot.status !== "ended") return;
    const wasSeated = this.snapshot.seat !== undefined;
    this.pending = undefined;
    this.snapshot = { status: roomId ? "loading" : "home", online: this.snapshot.online, roomId };
    this.emit();
    // The server keeps sending a seated socket its old Соба: start over on a fresh one.
    if (wasSeated && this.socket) {
      this.dropSocket();
      this.update({ online: undefined });
      if (!this.disposed) this.openSocket();
    } else if (this.snapshot.online) this.resume();
  }

  create(nickname: string, colour: Colour) {
    this.send({ type: "create", nickname, colour });
  }

  join(nickname: string, colour: Colour) {
    if (this.snapshot.roomId) this.send({ type: "join", room: this.snapshot.roomId, nickname, colour });
  }

  start() {
    this.send({ type: "start" });
  }

  end() {
    this.send({ type: "end" });
  }

  sendIntent(intent: Intent) {
    this.send({ type: "intent", intent });
  }

  /** Sends a message as is, clearing the last error. */
  send(message: ClientMessage) {
    if (this.socket?.readyState !== WebSocket.OPEN) return this.update({ error: "Нема врска. Се поврзуваме повторно…" });
    if (this.snapshot.error !== undefined) this.update({ error: undefined });
    this.transmit(message);
  }

  private transmit(message: ClientMessage) {
    if (message.type === "create" || message.type === "join" || message.type === "rejoin" || message.type === "peek") {
      this.pending = message.type;
    }
    this.socket?.send(JSON.stringify(message));
  }

  private openSocket() {
    const socket = new WebSocket(this.options.url);
    this.socket = socket;
    socket.onopen = () => {
      this.retries = 0;
      this.update({ online: true });
      this.resume();
    };
    socket.onmessage = (event) => this.receive(JSON.parse(String(event.data)) as ServerMessage);
    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.socket = undefined;
      this.pending = undefined;
      this.update({ online: false });
      if (this.disposed) return;
      const retryMs = this.options.retryMs ?? 1000;
      this.retryTimer = setTimeout(() => this.connect(), retryMs * Math.min(++this.retries, 5));
    };
  }

  private dropSocket() {
    const socket = this.socket;
    if (!socket) return;
    this.socket = undefined;
    this.pending = undefined;
    socket.onopen = socket.onmessage = socket.onclose = null;
    socket.close();
  }

  /** On a fresh socket: rejoin with the stored token, or ask who is in the Соба. */
  private resume() {
    const { roomId, status } = this.snapshot;
    if (!roomId || status === "ended" || status === "missing") return;
    const token = this.options.storage.getItem(tokenKey(roomId));
    this.transmit(token ? { type: "rejoin", room: roomId, token } : { type: "peek", room: roomId });
  }

  private receive(message: ServerMessage) {
    switch (message.type) {
      case "joined":
        this.pending = undefined;
        this.options.storage.setItem(tokenKey(message.room), message.token);
        return this.update({ status: "seated", roomId: message.room, seat: message.seat, error: undefined });
      case "room":
        this.pending = undefined;
        if (this.snapshot.status === "loading" || this.snapshot.status === "joining") {
          this.update({ status: "joining", room: message.info });
        }
        return;
      case "state": {
        const { view } = message;
        return this.update({
          status: "seated",
          seat: view.seat,
          view,
          room: { room: view.room, players: view.players, started: view.started },
        });
      }
      case "error":
        return this.refused(message.message);
      case "ended":
        if (this.snapshot.roomId) this.options.storage.removeItem(tokenKey(this.snapshot.roomId));
        return this.update({ status: "ended", view: undefined, room: undefined, error: undefined });
    }
  }

  private refused(error: string) {
    const pending = this.pending;
    this.pending = undefined;
    const { roomId } = this.snapshot;
    if (pending === "rejoin" && roomId) {
      // The token is stale (the seat or the Соба is gone): forget it and see the Соба as a newcomer.
      this.options.storage.removeItem(tokenKey(roomId));
      return this.transmit({ type: "peek", room: roomId });
    }
    if (pending === "peek") return this.update({ status: "missing" });
    this.update({ error });
    // Someone may have taken the colour or the last seat meanwhile: look again.
    if (pending === "join" && roomId) this.transmit({ type: "peek", room: roomId });
  }

  private update(change: Partial<RoomSnapshot>) {
    this.snapshot = { ...this.snapshot, ...change };
    this.emit();
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}
