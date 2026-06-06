export interface WeightedEdge {
  from: string;
  to: string;
  weight: number;
}

interface HeapNode<T> {
  priority: number;
  value: T;
}

export class MinHeap<T> {
  private readonly values: Array<HeapNode<T>> = [];

  get size(): number {
    return this.values.length;
  }

  push(value: T, priority: number): void {
    this.values.push({ value, priority });
    this.bubbleUp(this.values.length - 1);
  }

  pop(): HeapNode<T> | undefined {
    const first = this.values[0];
    const last = this.values.pop();
    if (first && last && this.values.length > 0) {
      this.values[0] = last;
      this.sinkDown(0);
    }
    return first;
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if ((this.values[parent]?.priority ?? 0) <= (this.values[index]?.priority ?? 0)) break;
      [this.values[parent], this.values[index]] = [this.values[index]!, this.values[parent]!];
      index = parent;
    }
  }

  private sinkDown(index: number): void {
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if ((this.values[left]?.priority ?? Number.POSITIVE_INFINITY) < (this.values[smallest]?.priority ?? 0)) {
        smallest = left;
      }
      if ((this.values[right]?.priority ?? Number.POSITIVE_INFINITY) < (this.values[smallest]?.priority ?? 0)) {
        smallest = right;
      }
      if (smallest === index) break;
      [this.values[index], this.values[smallest]] = [this.values[smallest]!, this.values[index]!];
      index = smallest;
    }
  }
}

export interface ShortestPathResult {
  distance: number;
  path: string[];
}

export function shortestPath(
  nodes: readonly string[],
  edges: readonly WeightedEdge[],
  source: string,
  target: string
): ShortestPathResult {
  const adjacency = new Map<string, WeightedEdge[]>();
  for (const node of nodes) adjacency.set(node, []);
  for (const edge of edges) adjacency.get(edge.from)?.push(edge);

  const distances = new Map<string, number>();
  const previous = new Map<string, string>();
  const queue = new MinHeap<string>();
  for (const node of nodes) distances.set(node, Number.POSITIVE_INFINITY);
  distances.set(source, 0);
  queue.push(source, 0);

  while (queue.size > 0) {
    const next = queue.pop();
    if (!next) break;
    const node = next.value;
    if (next.priority > (distances.get(node) ?? Number.POSITIVE_INFINITY)) continue;
    if (node === target) break;
    for (const edge of adjacency.get(node) ?? []) {
      const distance = (distances.get(node) ?? Number.POSITIVE_INFINITY) + edge.weight;
      if (distance < (distances.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        distances.set(edge.to, distance);
        previous.set(edge.to, node);
        queue.push(edge.to, distance);
      }
    }
  }

  const distance = distances.get(target) ?? Number.POSITIVE_INFINITY;
  if (!Number.isFinite(distance)) return { distance, path: [] };
  const path = [target];
  while (path[0] !== source) {
    const parent = previous.get(path[0]!);
    if (!parent) return { distance: Number.POSITIVE_INFINITY, path: [] };
    path.unshift(parent);
  }
  return { distance, path };
}

interface FlowEdge {
  to: number;
  rev: number;
  capacity: number;
  cost: number;
  originalCapacity: number;
}

export class MinCostMaxFlow {
  private readonly graph: FlowEdge[][];

  constructor(size: number) {
    this.graph = Array.from({ length: size }, () => []);
  }

  addEdge(from: number, to: number, capacity: number, cost: number): void {
    const forward: FlowEdge = {
      to,
      rev: this.graph[to]!.length,
      capacity,
      cost,
      originalCapacity: capacity
    };
    const backward: FlowEdge = {
      to: from,
      rev: this.graph[from]!.length,
      capacity: 0,
      cost: -cost,
      originalCapacity: 0
    };
    this.graph[from]!.push(forward);
    this.graph[to]!.push(backward);
  }

  minCostFlow(source: number, sink: number, maxFlow: number): { flow: number; cost: number } {
    let flow = 0;
    let cost = 0;
    const n = this.graph.length;

    while (flow < maxFlow) {
      const dist = Array.from({ length: n }, () => Number.POSITIVE_INFINITY);
      const inQueue = Array.from({ length: n }, () => false);
      const prevNode = Array.from({ length: n }, () => -1);
      const prevEdge = Array.from({ length: n }, () => -1);
      const queue: number[] = [source];
      dist[source] = 0;
      inQueue[source] = true;

      while (queue.length > 0) {
        const node = queue.shift()!;
        inQueue[node] = false;
        this.graph[node]!.forEach((edge, edgeIndex) => {
          if (edge.capacity > 0 && dist[edge.to]! > dist[node]! + edge.cost) {
            dist[edge.to] = dist[node]! + edge.cost;
            prevNode[edge.to] = node;
            prevEdge[edge.to] = edgeIndex;
            if (!inQueue[edge.to]) {
              queue.push(edge.to);
              inQueue[edge.to] = true;
            }
          }
        });
      }

      if (!Number.isFinite(dist[sink]!)) break;

      let add = maxFlow - flow;
      for (let node = sink; node !== source; node = prevNode[node]!) {
        add = Math.min(add, this.graph[prevNode[node]!]![prevEdge[node]!]!.capacity);
      }
      for (let node = sink; node !== source; node = prevNode[node]!) {
        const edge = this.graph[prevNode[node]!]![prevEdge[node]!]!;
        edge.capacity -= add;
        this.graph[node]![edge.rev]!.capacity += add;
      }
      flow += add;
      cost += add * dist[sink]!;
    }

    return { flow, cost };
  }

  usedEdges(): Array<{ from: number; to: number; flow: number; cost: number }> {
    const used: Array<{ from: number; to: number; flow: number; cost: number }> = [];
    this.graph.forEach((edges, from) => {
      edges.forEach((edge) => {
        const flow = edge.originalCapacity - edge.capacity;
        if (edge.originalCapacity > 0 && flow > 0) {
          used.push({ from, to: edge.to, flow, cost: edge.cost });
        }
      });
    });
    return used;
  }
}
