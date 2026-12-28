import "mocha";
import * as assert from "assert";
import { layoutGraph } from "../../commitGraph";

// "c:b a" is commit c with parents b and a
const layout = (...commits: string[]) =>
    layoutGraph(
        commits.map((text) => {
            const [node, parents] = text.split(":");
            return { node, parents: parents.split(" ").filter(Boolean) };
        })
    );

const lanes = (rows: ReturnType<typeof layoutGraph>) => rows.map((r) => r.lane);

suite("commit graph", () => {
    test("linear history stays in one lane", () => {
        const rows = layout("c:b", "b:a", "a:");
        assert.deepStrictEqual(lanes(rows), [0, 0, 0]);
        assert.deepStrictEqual(rows[0].top, []);
        assert.deepStrictEqual(rows[1].top, [{ from: 0, to: 0, color: 0 }]);
        assert.deepStrictEqual(rows[1].bottom, [{ from: 0, to: 0, color: 0 }]);
        assert.deepStrictEqual(rows[2].bottom, []);
        assert.deepStrictEqual(rows[2].after, []);
    });

    test("a branch joins its parent", () => {
        const rows = layout("c:a", "b:a", "a:");
        assert.deepStrictEqual(lanes(rows), [0, 1, 0]);
        assert.deepStrictEqual(rows[1].after, [
            { lane: 0, color: 0 },
            { lane: 1, color: 1 },
        ]);
        assert.deepStrictEqual(rows[2].top, [
            { from: 0, to: 0, color: 0 },
            { from: 1, to: 0, color: 1 },
        ]);
    });

    test("a merge opens a lane for its second parent", () => {
        const rows = layout("m:b a", "a:r", "b:r", "r:");
        assert.deepStrictEqual(lanes(rows), [0, 1, 0, 0]);
        assert.deepStrictEqual(rows[0].bottom, [
            { from: 0, to: 0, color: 0 },
            { from: 0, to: 1, color: 1 },
        ]);
        assert.strictEqual(rows[1].color, 1);
    });

    test("a merge into a lane already waiting for the parent", () => {
        const rows = layout("h:a", "m:b a", "b:a", "a:");
        assert.deepStrictEqual(rows[1].bottom, [
            { from: 0, to: 0, color: 0 },
            { from: 1, to: 1, color: 1 },
            { from: 1, to: 0, color: 0 },
        ]);
    });

    test("a parent outside the page keeps its lane to the bottom", () => {
        const rows = layout("c:x", "b:a", "a:");
        assert.deepStrictEqual(lanes(rows), [0, 1, 1]);
        assert.deepStrictEqual(rows[2].after, [{ lane: 0, color: 0 }]);
    });

    test("free lanes are reused with a new colour", () => {
        const rows = layout("d:a", "c:", "b:a", "a:");
        assert.deepStrictEqual(lanes(rows), [0, 1, 1, 0]);
        assert.strictEqual(rows[1].color, 1);
        assert.strictEqual(rows[2].color, 2);
    });
});
