export const diffJsonDeep = (oldVal, newVal, pathPrefix = '', options = {}) => {
    const removed = []
    const added = []
    const modified = []

    const arrayMatcher = options.arrayMatcher || 'id'
    const isObject = (val) =>
        val && typeof val === 'object' && !Array.isArray(val)
    const isArray = Array.isArray

    function deepHash(val) {
        if (isArray(val)) {
            return `[${val.map(deepHash).join(',')}]`
        } else if (isObject(val)) {
            const keys = Object.keys(val).sort()
            return `{${keys
                .map((k) => `${JSON.stringify(k)}:${deepHash(val[k])}`)
                .join(',')}}`
        } else {
            return JSON.stringify(val)
        }
    }

    function getMatcherKey(obj) {
        if (typeof arrayMatcher === 'string') {
            return obj[arrayMatcher]
        }
        if (Array.isArray(arrayMatcher)) {
            return arrayMatcher.map((k) => obj[k]).join('|')
        }
        return null
    }

    function findMatchesWithMatcher(oldArr, newArr, path) {
        if (typeof arrayMatcher === 'function') {
            const matchedNew = new Set()
            oldArr.forEach((o, i) => {
                const matchIdx = newArr.findIndex(
                    (n, j) => !matchedNew.has(j) && arrayMatcher(o, n)
                )
                if (matchIdx === -1) {
                    removed.push({ path: `${path}[${i}]`, value: o })
                } else {
                    matchedNew.add(matchIdx)
                    const subDiff = diffJsonDeep(
                        o,
                        newArr[matchIdx],
                        `${path}[${i}]`,
                        options
                    )
                    removed.push(...subDiff.removed)
                    added.push(...subDiff.added)
                    modified.push(...subDiff.modified)
                }
            })
            newArr.forEach((n, j) => {
                if (![...matchedNew].includes(j)) {
                    added.push({ path: `${path}[${j}]`, value: n })
                }
            })
            return
        }

        const oldMap = new Map()
        const newMap = new Map()

        oldArr.forEach((o, idx) =>
            oldMap.set(getMatcherKey(o), { idx, obj: o })
        )
        newArr.forEach((o, idx) =>
            newMap.set(getMatcherKey(o), { idx, obj: o })
        )

        const allKeys = new Set([...oldMap.keys(), ...newMap.keys()])
        for (const key of allKeys) {
            const fullPath = `${path}[${key}]`
            if (!newMap.has(key)) {
                removed.push({ path: fullPath, value: oldMap.get(key).obj })
            } else if (!oldMap.has(key)) {
                added.push({ path: fullPath, value: newMap.get(key).obj })
            } else {
                const subDiff = diffJsonDeep(
                    oldMap.get(key).obj,
                    newMap.get(key).obj,
                    fullPath,
                    options
                )
                removed.push(...subDiff.removed)
                added.push(...subDiff.added)
                modified.push(...subDiff.modified)
            }
        }
    }

    if (isObject(oldVal) && isObject(newVal)) {
        const allKeys = new Set([
            ...Object.keys(oldVal),
            ...Object.keys(newVal),
        ])
        for (const key of allKeys) {
            const fullPath = pathPrefix ? `${pathPrefix}.${key}` : key
            if (!(key in newVal)) {
                removed.push({ path: fullPath, value: oldVal[key] })
            } else if (!(key in oldVal)) {
                added.push({ path: fullPath, value: newVal[key] })
            } else {
                const subDiff = diffJsonDeep(
                    oldVal[key],
                    newVal[key],
                    fullPath,
                    options
                )
                removed.push(...subDiff.removed)
                added.push(...subDiff.added)
                modified.push(...subDiff.modified)
            }
        }
    } else if (isArray(oldVal) && isArray(newVal)) {
        const oldIsObjectArray = oldVal.every(isObject)
        const newIsObjectArray = newVal.every(isObject)

        if (oldIsObjectArray && newIsObjectArray) {
            if (
                typeof arrayMatcher === 'function' ||
                (typeof arrayMatcher === 'string' &&
                    oldVal.every((o) => arrayMatcher in o) &&
                    newVal.every((o) => arrayMatcher in o)) ||
                (Array.isArray(arrayMatcher) &&
                    oldVal.every((o) => arrayMatcher.every((k) => k in o)) &&
                    newVal.every((o) => arrayMatcher.every((k) => k in o)))
            ) {
                findMatchesWithMatcher(oldVal, newVal, pathPrefix)
            } else {
                const oldMap = new Map()
                const newMap = new Map()

                oldVal.forEach((o, idx) =>
                    oldMap.set(deepHash(o), { idx, obj: o })
                )
                newVal.forEach((o, idx) =>
                    newMap.set(deepHash(o), { idx, obj: o })
                )

                const matchedHashes = new Set()
                oldMap.forEach(({ idx, obj }, hash) => {
                    const fullPath = `${pathPrefix}[${idx}]`
                    if (!newMap.has(hash)) {
                        removed.push({ path: fullPath, value: obj })
                    } else {
                        matchedHashes.add(hash)
                        const subDiff = diffJsonDeep(
                            obj,
                            newMap.get(hash).obj,
                            fullPath,
                            options
                        )
                        removed.push(...subDiff.removed)
                        added.push(...subDiff.added)
                        modified.push(...subDiff.modified)
                    }
                })
                newMap.forEach(({ idx, obj }, hash) => {
                    if (!matchedHashes.has(hash)) {
                        added.push({
                            path: `${pathPrefix}[${idx}]`,
                            value: obj,
                        })
                    }
                })
            }
        } else {
            const maxLen = Math.max(oldVal.length, newVal.length)
            for (let i = 0; i < maxLen; i++) {
                const fullPath = `${pathPrefix}[${i}]`
                if (i >= oldVal.length) {
                    added.push({ path: fullPath, value: newVal[i] })
                } else if (i >= newVal.length) {
                    removed.push({ path: fullPath, value: oldVal[i] })
                } else {
                    const subDiff = diffJsonDeep(
                        oldVal[i],
                        newVal[i],
                        fullPath,
                        options
                    )
                    removed.push(...subDiff.removed)
                    added.push(...subDiff.added)
                    modified.push(...subDiff.modified)
                }
            }
        }
    } else if (oldVal !== newVal) {
        modified.push({ path: pathPrefix, oldValue: oldVal, newValue: newVal })
    }

    return { removed, added, modified }
}
