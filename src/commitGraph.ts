// Lane layout for the commit graph. Pure: no `vscode` import.

export interface GraphCommit {
    node: string;
    parents: string[];
}

export interface Lane {
    lane: number;
    color: number;
}

export interface Segment {
    from: number;
    to: number;
    color: number;
}

export interface GraphRow extends Lane {
    // lines from the top edge of the row to its middle
    top: Segment[];
    // lines from the middle of the row to its bottom edge
    bottom: Segment[];
    // lanes running below the row, used to continue lines past expanded rows
    after: Lane[];
}

interface OpenLane {
    node: string;
    color: number;
}

/**
 * Commits must be in display order: newest first, children before parents.
 * A parent which is not among them keeps its lane to the bottom.
 */
export function layoutGraph(commits: GraphCommit[]): GraphRow[] {
    const lanes: (OpenLane | undefined)[] = [];
    let nextColor = 0;

    const freeLane = (): number => {
        let i = 0;
        while (lanes[i]) {
            i++;
        }
        return i;
    };

    return commits.map(({ node, parents }) => {
        const incoming: number[] = [];
        lanes.forEach((open, i) => {
            if (open && open.node === node) {
                incoming.push(i);
            }
        });

        const isHead = incoming.length === 0;
        const lane = isHead ? freeLane() : incoming[0];
        const color = isHead ? nextColor++ : lanes[lane]!.color;
        const top: Segment[] = [];
        const bottom: Segment[] = [];

        lanes.forEach((open, i) => {
            if (!open) {
                return;
            }
            if (open.node === node) {
                top.push({ from: i, to: lane, color: open.color });
                lanes[i] = undefined;
            } else {
                top.push({ from: i, to: i, color: open.color });
                bottom.push({ from: i, to: i, color: open.color });
            }
        });

        parents.forEach((parent, index) => {
            if (parents.indexOf(parent) !== index) {
                return;
            }

            if (index === 0) {
                lanes[lane] = { node: parent, color };
                bottom.push({ from: lane, to: lane, color });
                return;
            }

            let target = lanes.findIndex((l) => !!l && l.node === parent);
            if (target < 0) {
                target = freeLane();
                lanes[target] = { node: parent, color: nextColor++ };
            }
            bottom.push({
                from: lane,
                to: target,
                color: lanes[target]!.color,
            });
        });

        const after: Lane[] = [];
        lanes.forEach((open, i) => {
            if (open) {
                after.push({ lane: i, color: open.color });
            }
        });

        return { lane, color, top, bottom, after };
    });
}
