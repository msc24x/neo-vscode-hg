import * as assert from "assert";
import { commands } from "vscode";
import { yieldToOriginal } from "../../main";

suite("original extension conflict", () => {
    test("initialises when the original is not enabled", () => {
        const asked: string[] = [];
        assert.strictEqual(
            yieldToOriginal((id) => void asked.push(id)),
            false
        );
        assert.deepStrictEqual(asked, ["mrcrowl.hg"]);
    });

    test("stands aside when the original is enabled", async () => {
        try {
            assert.strictEqual(
                yieldToOriginal(() => ({})),
                true
            );
        } finally {
            await commands.executeCommand(
                "setContext",
                "hg.originalEnabled",
                false
            );
        }
    });
});
