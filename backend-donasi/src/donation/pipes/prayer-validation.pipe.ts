import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

/**
 * PrayerValidationPipe
 * 
 * Strict Content Validation for Donation Flow.
 * Logic: "If the message is toxic/spam (e.g. gambling ads), REJECT the money too."
 * 
 * By doing this at the API level, we prevent "Dirty Money" from generating 
 * a transaction record or invoice ID, effectively blocking the donation process entirely.
 */
@Injectable()
export class PrayerValidationPipe implements PipeTransform {
    // Advanced patterns to catch "intent" without just keywords
    private readonly spamPatterns = [
        /(08|62|\+62)(\d{2,}-?){3,}/, // Phone numbers
        /(domino|scatter|chip|koin).*(murah|disk|wa|hub)/i, // Selling game items
        /(link|situs).*(gacor|maxwin|daftar)/i, // Gambling promotion logic
        /(\.|dot|titik)\s*(com|net|org|id|xyz|site)/i, // Obfuscated content URLs
    ];

    private readonly coreBlacklist = [
        'slot', 'gacor', 'judi', 'togel', 'zeus', 'maxwin',
        'depo', 'casino', 'bola88', 'sbobet', 'poker', 'qq',
        'anjing', 'goblok', 'tolol', 'bangsat', 'babi', 'kontol',
        'memek', 'jancok', 'asu', 'yatim', 'mampus'
    ];

    transform(value: any) {
        const message = value?.prayer || value?.prayerMessage;

        if (message) {
            const cleanMessage = this.normalizeText(message);

            // 1. Check for specific spam logic patterns (Conversational Spam)
            const isSpamPattern = this.spamPatterns.some(pattern => pattern.test(cleanMessage));
            if (isSpamPattern) {
                throw new BadRequestException("Pesan terdeteksi mengandung promosi atau spam terlarang.");
            }

            // 2. Check for hidden/obfuscated keywords
            // This detects: "S.L.O.T", "G A C O R", "J_U_D_I"
            const containsBlacklist = this.coreBlacklist.some(word => {
                // Exact match in normalized text
                if (cleanMessage.includes(word)) return true;

                // Leetspeak/Spacing check for short words (>= 3 chars)
                if (word.length >= 3) {
                    // Create a dynamic regex for the word: s[\W_]*l[\W_]*o[\W_]*t
                    const pattern = word.split('').join('[\\W_]*');
                    const regex = new RegExp(pattern, 'i');
                    return regex.test(message); // Test against original to catch "s.l.o.t"
                }
                return false;
            });

            if (containsBlacklist) {
                throw new BadRequestException("Mohon gunakan bahasa yang sopan dan hindari promosi terlarang.");
            }
        }

        return value;
    }

    /**
     * Normalizes text to reveal hidden intent:
     * - "G_A_C_O_R" -> "gacor"
     * - "Am1n" -> "amin" (basic leet)
     * - "Anjjjjjing" -> "anjing" (repeated chars)
     */
    private normalizeText(text: string): string {
        let normalized = text.toLowerCase();

        // 1. Replace Leet Speak (Basic)
        normalized = normalized
            .replace(/0/g, 'o')
            .replace(/1/g, 'i')
            .replace(/3/g, 'e')
            .replace(/4/g, 'a')
            .replace(/5/g, 's')
            .replace(/@/g, 'a')
            .replace(/\$/g, 's');

        // 2. Remove all non-alphanumeric characters (to join "j u d i" -> "judi")
        // But keep spaces to distinguish words for sentence analysis
        // For distinct blocklist check, we might want a version without spaces too, 
        // but for now let's clean up repetitive punctuation.
        normalized = normalized.replace(/[^a-z0-9\s]/g, '');

        // 3. Collapse repeated characters (e.g., "gacoooor" -> "gacor")
        // Note: This relies on the blacklist words having no repeated chars usually, 
        // or we handle specifically. "babi" has no repeated chars. "mampus" has no.
        // It helps with "annnjjjiiing".
        normalized = normalized.replace(/(.)\1+/g, '$1');

        return normalized;
    }
}
