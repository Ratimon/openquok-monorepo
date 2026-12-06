export async function withOperationTimeout<T>(
    operation: Promise<T>,
    timeoutMs: number,
    label: string
): Promise<T> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
            () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
            timeoutMs
        );
    });
    try {
        return await Promise.race([operation, timeout]);
    } finally {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
}