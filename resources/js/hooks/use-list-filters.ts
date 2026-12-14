import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

export default function useListFilters<S extends string = 'all'>(
    url: string,
    initial: { search: string; status?: S },
    filterKey = 'status',
    options?: { query?: Record<string, string | undefined>; enabled?: boolean },
) {
    const extraQuery = options?.query;
    const enabled = options?.enabled ?? true;
    const [search, setSearch] = useState(initial.search ?? '');
    const [status, setStatus] = useState<S | 'all'>(initial.status ?? 'all');
    const isMounted = useRef(true);
    const prevStatus = useRef(initial.status ?? 'all');
    const prevSearch = useRef(initial.search ?? '');

    useEffect(() => {
        if (!isMounted.current) return;

        if (!enabled) return;

        const statusChanged = prevStatus.current !== status;
        const searchChanged = prevSearch.current !== search;

        if (statusChanged || searchChanged) {
            prevStatus.current = status;
            prevSearch.current = search;

            const params: Record<string, string | undefined> = {
                ...extraQuery,
                search: search || undefined,
                [filterKey]: status === 'all' ? undefined : status,
            };

            // Remove undefined values
            Object.keys(params).forEach(key => {
                if (params[key] === undefined) {
                    delete params[key];
                }
            });

            router.get(url, params, { preserveState: true, preserveScroll: true, replace: true });
        }
    }, [search, status, url, filterKey, extraQuery, enabled]);

    useEffect(() => {
        isMounted.current = true;
        return () => { isMounted.current = false; };
    }, []);

    return {
        search,
        setSearch,
        status,
        setStatus,
        hasFilters: search !== '' || status !== 'all' || Object.values(extraQuery ?? {}).some(Boolean),
    };
}