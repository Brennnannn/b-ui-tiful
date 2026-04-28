import { Home } from "lucide-react";

export interface PathItem<TMeta = unknown> {
    name: string;
    children?: PathItem<TMeta>[];
    parent?: PathItem<TMeta>;
    meta?: TMeta;
}

interface ExplorerProps<TMeta = unknown> {
    path: PathItem<TMeta>;
    setPath: (item: PathItem<TMeta>) => void;
}

export function tracePath<TMeta>(item: PathItem<TMeta>): PathItem<TMeta>[] {
    if (item.parent) {
        return [...tracePath(item.parent), item]
    } else {
        return [item]
    }
}

export function ExplorerHeader<TMeta = unknown>({
    path,
    setPath
}: ExplorerProps<TMeta>) {

    return (
        <div className="flex gap-2">
            <div className="flex-1">
                <div className="relative">
                    <div className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-1 focus:ring-primary focus:border-transparent min-h-[42px] flex items-center flex-wrap gap-1">
                        {!path.parent ? (
                            <span className="text-text-muted text-sm">No path selected</span>
                        ) : (
                            tracePath(path).map((item, index) => (
                                index == 0 ? (
                                    <Home
                                        key={index}
                                        onClick={() => setPath(item)}
                                        className='absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted h-5 w-5 cursor-pointer hover:text-primary transition-colors'
                                    />
                                ) : (
                                    <div key={index} className="flex items-center">
                                        <span className="text-text-muted mx-1">/</span>
                                        <button
                                            onClick={() => setPath(item)}
                                            className="px-2 py-1 rounded hover:bg-hover-1 transition-colors cursor-pointer text-sm font-medium"
                                        >
                                            {item.name}
                                        </button>
                                    </div>
                                )
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}