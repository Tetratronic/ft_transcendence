import {promises as fs} from 'fs'
import {join, normalize, sep} from 'path'
import {UPLOAD_DIR, UPLOAD_URL_PREFIX} from './posts.constants'

export function resolveUploadPath(imageUrl: string): string | null {
    if (!imageUrl.startsWith(UPLOAD_URL_PREFIX))
        return null
    const filename = imageUrl.slice(UPLOAD_URL_PREFIX.length)
    if (!filename || filename.includes('/') || filename.includes('\\'))
        return null

    const fullPath = normalize(join(UPLOAD_DIR, filename))
    if (!fullPath.startsWith(UPLOAD_DIR + sep))
        return null
    return fullPath
}

export async function deleteImageFile(imageUrl?: string | null): Promise<void> {
    if (!imageUrl)
        return

    const filePath = resolveUploadPath(imageUrl);
    if (!filePath) {
        console.warn(`UPLOADS refused to delete outside uploads/: ${imageUrl}`)
        return
    }

    try {
        await fs.unlink(filePath);
    } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code
        if (code === 'ENOENT')
            return
        console.error(`UPLOADS could not delete ${filePath}:`, err)
    }
}