import { RefObject, useEffect, useState } from "react";
import { Size } from "./zoom";

/** Content-box size of an element, kept up to date with ResizeObserver. {0,0} until measured. */
export function useElementSize(element: HTMLElement | null): Size {
    const [size, setSize] = useState<Size>({ width: 0, height: 0 });

    useEffect(() => {
        if (!element) {
            return;
        }
        const update = (): void => {
            const { clientWidth: width, clientHeight: height } = element;
            setSize(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
        };
        update();
        if (typeof ResizeObserver === "undefined") {
            return;
        }
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);

    return size;
}

/**
 * Whether `target` is within `root` (extended by `rootMargin`). Without IntersectionObserver
 * (e.g. jsdom) everything counts as visible.
 */
export function useInView(target: RefObject<Element>, root: Element | null, rootMargin: string): boolean {
    const [inView, setInView] = useState(typeof IntersectionObserver === "undefined");

    useEffect(() => {
        const element = target.current;
        if (!element || !root || typeof IntersectionObserver === "undefined") {
            return;
        }
        const observer = new IntersectionObserver(entries => setInView(entries[entries.length - 1].isIntersecting), {
            root,
            rootMargin
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [target, root, rootMargin]);

    return inView;
}
