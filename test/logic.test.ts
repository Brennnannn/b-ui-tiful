import { describe, expect, it } from "vitest";
import { applyNavMove, findNavItem, navLink, navNode, resolveNavDrop, adjustPriority, tracePath, pageRange, lastPage } from "../index";
import type { PathItem } from "../index";

const tree = [
    navLink({ id: "a", label: "A", link: "/a" }),
    navNode({
        id: "f", label: "Folder", children: [
            navLink({ id: "b", label: "B", link: "/b" }),
            navNode({ id: "g", label: "Inner", children: [navLink({ id: "c", label: "C", link: "/c" })] }),
        ],
    }),
    navLink({ id: "d", label: "D", link: "/d" }),
];

describe("findNavItem", () => {
    it("finds a nested item with its parent and siblings", () => {
        const found = findNavItem(tree, "c");
        expect(found?.item.label).toBe("C");
        expect(found?.parentId).toBe("g");
        expect(found?.siblings).toHaveLength(1);
    });

    it("returns null for an unknown id", () => {
        expect(findNavItem(tree, "nope")).toBeNull();
    });
});

describe("resolveNavDrop", () => {
    it("drops into a node at the end of its children", () => {
        expect(resolveNavDrop(tree, "a", "f", "into")).toEqual({ id: "a", parentId: "f", index: 2 });
    });

    it("places before and after a sibling, counted without the dragged item", () => {
        expect(resolveNavDrop(tree, "a", "d", "before")).toEqual({ id: "a", parentId: null, index: 1 });
        expect(resolveNavDrop(tree, "a", "d", "after")).toEqual({ id: "a", parentId: null, index: 2 });
    });

    it("refuses a folder into itself or its own subtree", () => {
        expect(resolveNavDrop(tree, "f", "f", "into")).toBeNull();
        expect(resolveNavDrop(tree, "f", "g", "into")).toBeNull();
        expect(resolveNavDrop(tree, "f", "c", "before")).toBeNull();
    });

    it("refuses into a non-node and onto itself", () => {
        expect(resolveNavDrop(tree, "a", "d", "into")).toBeNull();
        expect(resolveNavDrop(tree, "a", "a", "before")).toBeNull();
    });

    it("moves to the end of the top level for a null target", () => {
        expect(resolveNavDrop(tree, "b", null, "after")).toEqual({ id: "b", parentId: null, index: 3 });
    });
});

describe("applyNavMove", () => {
    const flat = [
        { id: "a", parent: null },
        { id: "f", parent: null },
        { id: "b", parent: "f" },
        { id: "d", parent: null },
    ];

    it("reparents and orders among the new siblings", () => {
        const moved = applyNavMove(flat, { id: "a", parentId: "f", index: 0 });
        expect(moved.map((e) => `${e.id}:${e.parent}`)).toEqual(["f:null", "a:f", "b:f", "d:null"]);
    });

    it("appends after the last sibling when index is past the end", () => {
        const moved = applyNavMove(flat, { id: "a", parentId: null, index: 2 });
        expect(moved.map((e) => e.id)).toEqual(["f", "b", "d", "a"]);
    });

    it("leaves the list alone for an unknown id", () => {
        expect(applyNavMove(flat, { id: "x", parentId: null, index: 0 })).toBe(flat);
    });
});

describe("adjustPriority", () => {
    it("moves an item down, accounting for its own removal", () => {
        expect(adjustPriority(["a", "b", "c"], "a", 2)).toEqual(["b", "a", "c"]);
    });

    it("moves an item up and to the end", () => {
        expect(adjustPriority(["a", "b", "c"], "c", 0)).toEqual(["c", "a", "b"]);
        expect(adjustPriority(["a", "b", "c"], "a", 3)).toEqual(["b", "c", "a"]);
    });

    it("inserts an item that isn't in the list", () => {
        expect(adjustPriority(["a", "b"], "z", 1)).toEqual(["a", "z", "b"]);
    });
});

describe("tracePath", () => {
    it("walks parents from the root down", () => {
        const root: PathItem = { name: "root" };
        const mid: PathItem = { name: "mid", parent: root };
        const leaf: PathItem = { name: "leaf", parent: mid };
        expect(tracePath(leaf).map((p) => p.name)).toEqual(["root", "mid", "leaf"]);
        expect(tracePath(root)).toEqual([root]);
    });
});

describe("pageRange / lastPage", () => {
    it("gives the inclusive range of a page", () => {
        expect(pageRange(0, 10)).toEqual({ page: 0, pageSize: 10, from: 0, to: 9 });
        expect(pageRange(2, 25)).toEqual({ page: 2, pageSize: 25, from: 50, to: 74 });
    });

    it("finds the last page, 0 when empty", () => {
        expect(lastPage(0, 10)).toBe(0);
        expect(lastPage(10, 10)).toBe(0);
        expect(lastPage(11, 10)).toBe(1);
        expect(lastPage(47, 10)).toBe(4);
    });
});
