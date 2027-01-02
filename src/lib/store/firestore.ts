import "server-only";
import {
  FieldPath,
  FieldValue,
  type DocumentReference,
  type Query,
} from "firebase-admin/firestore";
import { adminDb } from "../firebase/admin";
import {
  fromDocs,
  toPrivateDoc,
  toPublicDoc,
  type PrivateOrderDoc,
  type PublicOrderDoc,
} from "../firebase/convert";
import type { MenuOverride, MenuOverrides, MenuSetup } from "../menu";
import type { OrderingOverride } from "../opening";
import type { Order } from "../orders";
import type { Photo } from "../photo";
import type { PushStore, Store } from "./types";

/**
 * Firestore backend (Firebase Admin SDK, server side only).
 *
 * Cost awareness (Spark plan = ~50k reads / 20k writes per day): avoid anything that scans orders.
 * Browsers get live updates through Firestore listeners (see components/live), never by polling these methods.
 */
export function createFirestoreStore(): Store {
  const db = adminDb();
  const orders = () => db.collection("orders");
  const priv = () => db.collection("orderPrivate");
  const soldOutRef = () => db.doc("menu/soldOut");
  /**
   * Replaces one entry of a map wholesale (a plain merge would keep stale sub-fields), or deletes it. `update` because
   * `mergeFields` fails for ids with a dot; it needs the document to exist.
   */
  const setEntry = (
    ref: DocumentReference,
    map: string,
    id: string,
    value: object | null,
  ) =>
    db
      .batch()
      .set(ref, {}, { merge: true })
      .update(ref, new FieldPath(map, id), value ?? FieldValue.delete())
      .commit();
  const overridesRef = () => db.doc("menu/overrides");
  const setupRef = () => db.doc("menu/setup");
  const photoRef = (id: string) => db.collection("menuPhotos").doc(id);
  const orderingRef = () => db.doc("meta/ordering");
  const staffPushRef = () => db.doc("meta/staffPush");

  async function load(query: Query): Promise<Order[]> {
    const snap = await query.get();
    if (snap.empty) return [];
    const privs = await db.getAll(...snap.docs.map((d) => priv().doc(d.id)));
    return snap.docs.map((d, i) =>
      fromDocs(
        d.data() as PublicOrderDoc,
        privs[i].data() as PrivateOrderDoc | undefined,
      ),
    );
  }

  const push: PushStore = {
    async addOrderToken(orderId, token) {
      await priv()
        .doc(orderId)
        .set({ fcmTokens: FieldValue.arrayUnion(token) }, { merge: true });
    },
    async getOrderTokens(orderId) {
      const snap = await priv().doc(orderId).get();
      return (snap.get("fcmTokens") as string[] | undefined) ?? [];
    },
    async removeOrderTokens(orderId, tokens) {
      if (!tokens.length) return;
      await priv()
        .doc(orderId)
        .set({ fcmTokens: FieldValue.arrayRemove(...tokens) }, { merge: true });
    },
    async addStaffToken(token) {
      await staffPushRef().set(
        { tokens: FieldValue.arrayUnion(token) },
        { merge: true },
      );
    },
    async getStaffTokens() {
      const snap = await staffPushRef().get();
      return (snap.get("tokens") as string[] | undefined) ?? [];
    },
    async removeStaffTokens(tokens) {
      if (!tokens.length) return;
      await staffPushRef().set(
        { tokens: FieldValue.arrayRemove(...tokens) },
        { merge: true },
      );
    },
  };

  return {
    kind: "firestore",
    push,

    async nextOrderNumber() {
      // Transaction so two simultaneous orders never get the same number. Numbers start at 101.
      const ref = db.doc("meta/counters");
      return db.runTransaction(async (t) => {
        const snap = await t.get(ref);
        const next = ((snap.get("orderSeq") as number | undefined) ?? 0) + 1;
        t.set(ref, { orderSeq: next }, { merge: true });
        return next + 100;
      });
    },

    async saveOrder(order) {
      const batch = db.batch();
      batch.set(orders().doc(order.id), toPublicDoc(order));
      // merge: never wipe push tokens stored on the private doc
      batch.set(priv().doc(order.id), toPrivateDoc(order), { merge: true });
      await batch.commit();
    },

    async getOrder(id) {
      const [pub, pr] = await Promise.all([
        orders().doc(id).get(),
        priv().doc(id).get(),
      ]);
      if (!pub.exists) return null;
      return fromDocs(
        pub.data() as PublicOrderDoc,
        pr.data() as PrivateOrderDoc | undefined,
      );
    },

    listOrders: (limit) =>
      load(orders().orderBy("createdAtMs", "desc").limit(limit)),
    listUpcoming: (since, limit) =>
      load(
        orders()
          .where("scheduledForMs", ">=", since.getTime())
          .orderBy("scheduledForMs")
          .limit(limit),
      ),

    async getSoldOut() {
      const snap = await soldOutRef().get();
      return new Set((snap.get("ids") as string[] | undefined) ?? []);
    },

    async setSoldOut(itemId, soldOut) {
      await soldOutRef().set(
        {
          ids: soldOut
            ? FieldValue.arrayUnion(itemId)
            : FieldValue.arrayRemove(itemId),
        },
        { merge: true },
      );
    },

    async getMenuOverrides() {
      const snap = await overridesRef().get();
      return (snap.get("items") as MenuOverrides | undefined) ?? {};
    },

    async setMenuOverride(itemId, override: MenuOverride | null) {
      await setEntry(overridesRef(), "items", itemId, override);
    },

    async getMenuSetup() {
      const snap = await setupRef().get();
      return { lists: {}, ...(snap.data() as Partial<MenuSetup> | undefined) };
    },

    async saveMenuSetup(part) {
      await setupRef().set(part, { mergeFields: Object.keys(part) });
    },

    async saveChoiceList(id, list) {
      await setEntry(setupRef(), "lists", id, list);
    },

    async getPhoto(id) {
      const snap = await photoRef(id).get();
      return snap.exists
        ? { type: snap.get("type") as Photo["type"], data: snap.get("data") }
        : null;
    },

    async savePhoto(id, { type, data }) {
      await photoRef(id).set({ type, data: Buffer.from(data) });
    },

    async deletePhoto(id) {
      await photoRef(id).delete();
    },

    async getOrderingOverride() {
      const snap = await orderingRef().get();
      return (snap.get("override") as OrderingOverride | undefined) ?? null;
    },

    async setOrderingOverride(override) {
      await orderingRef().set({ override });
    },
  };
}
