import assert from "node:assert/strict";
import test from "node:test";
import { toast } from "sonner";
import { withMutationToast } from "../lib/mutation-notifications";

test("notifies once after a mutation succeeds and returns its result", async () => {
  const original = toast.success;
  const calls: Array<Parameters<typeof toast.success>> = [];
  toast.success = (...args: Parameters<typeof toast.success>) => {
    calls.push(args);
    return "test-toast";
  };

  try {
    const { promise, resolve } = Promise.withResolvers();
    const result = withMutationToast(promise, "Post published.");
    assert.equal(calls.length, 0);

    const post = { id: "post-1" };
    resolve(post);
    assert.equal(await result, post);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], ["Post published."]);
  } finally {
    toast.success = original;
  }
});

test("reports the API error and preserves it for the caller", async () => {
  const original = toast.error;
  const calls: Array<Parameters<typeof toast.error>> = [];
  toast.error = (...args: Parameters<typeof toast.error>) => {
    calls.push(args);
    return "test-toast";
  };

  try {
    const error = new Error("Transfer your teams first.");
    await assert.rejects(
      withMutationToast(Promise.reject(error), "Account deleted."),
      (caught) => caught === error,
    );
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [error.message]);
  } finally {
    toast.error = original;
  }
});
