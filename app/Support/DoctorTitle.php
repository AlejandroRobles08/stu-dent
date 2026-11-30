<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Detecta si el primer nombre del alumno suele ser masculino o femenino para tratarlo
 * como "Doctor" o "Doctora". Es una aproximación: el alumno puede elegirlo a mano en su perfil.
 */
class DoctorTitle
{
    /** Preferencias guardadas en users.title (null = automático). */
    public const OPTIONS = ['doctor', 'doctora', 'ninguno'];

    /** Nombres comunes en México que no siguen la regla de la terminación. */
    private const MALE = [
        'jose', 'luis', 'juan', 'carlos', 'jesus', 'miguel', 'angel', 'david', 'daniel', 'jorge', 'manuel', 'ivan',
        'oscar', 'raul', 'adrian', 'cesar', 'victor', 'hector', 'ruben', 'abel', 'israel', 'samuel', 'joel', 'noel',
        'gabriel', 'rafael', 'ismael', 'manuel', 'emmanuel', 'emanuel', 'axel', 'alexis', 'aldair', 'uriel', 'ariel',
        'josue', 'andres', 'tomas', 'nicolas', 'matias', 'elias', 'jonas', 'moises', 'julian', 'cristian', 'christian',
        'sebastian', 'fabian', 'damian', 'adan', 'efrain', 'joaquin', 'martin', 'agustin', 'german', 'ramon', 'simon',
        'leon', 'saul', 'alan', 'brian', 'bryan', 'kevin', 'edwin', 'erick', 'eric', 'isaac', 'jacob', 'abraham',
        'benjamin', 'alexander', 'oliver', 'diego', 'santiago', 'emiliano', 'leonardo', 'ricardo', 'eduardo', 'fernando',
        'alejandro', 'francisco', 'roberto', 'alberto', 'arturo', 'antonio', 'sergio', 'gerardo', 'rodrigo', 'gustavo',
        'enrique', 'felipe', 'guillermo', 'jaime', 'jose maria', 'elian', 'iker', 'luca',
        'aaron', 'omar', 'yahir', 'johan', 'jair', 'abdiel', 'gael', 'dylan', 'mateo', 'pablo', 'hugo', 'marco', 'mario',
        'pedro', 'raymundo', 'rogelio', 'rene', 'jose luis', 'juan carlos', 'misael', 'eliseo', 'osvaldo', 'esteban',
        'joshua', 'noah', 'elijah', 'isaias', 'jeremias', 'bautista', 'jonathan', 'christopher', 'cristopher', 'jahir',
        'irving', 'william', 'steven', 'jordan', 'mauricio', 'patricio', 'ulises', 'aquiles', 'baltazar', 'jesus manuel',
    ];

    private const FEMALE = [
        'maria', 'guadalupe', 'lupita', 'carmen', 'pilar', 'rocio', 'consuelo', 'mercedes', 'dolores', 'lourdes',
        'raquel', 'isabel', 'ruth', 'ester', 'esther', 'beatriz', 'ines', 'luz', 'flor', 'abigail', 'miriam', 'belen',
        'jazmin', 'yazmin', 'carmen', 'leslie', 'nayeli', 'itzel', 'citlali', 'xochitl', 'aranza', 'arantza', 'sol',
        'karen', 'evelyn', 'jennifer', 'lizbeth', 'elizabeth', 'nicole', 'michelle', 'ashley', 'kimberly', 'shirley',
        'astrid', 'ingrid', 'mabel', 'maribel', 'marisol', 'noemi', 'nohemi', 'rosario', 'socorro', 'amparo', 'aracely',
        'araceli', 'yuridia', 'joselin', 'jocelyn', 'monserrat', 'montserrat', 'judith', 'edith', 'lilian', 'lillian',
        'vivian', 'iris', 'denisse', 'denise', 'ximena', 'jimena', 'paz', 'nieves', 'trinidad', 'abril', 'scarlett',
        'mariel', 'rachel', 'isis', 'beth', 'alison', 'allison', 'grecia', 'zoe', 'chloe', 'renee', 'irene', 'aimee',
    ];

    /** Para el saludo: "Doctora Ana", "Doctor Luis" o solo "Ana" si no se pudo saber. */
    public static function salutation(string $fullName, ?string $preference): string
    {
        $first = self::firstName($fullName);
        $title = self::title($fullName, $preference);

        return $title ? "{$title} {$first}" : $first;
    }

    /** "Doctor", "Doctora" o null (preferencia "ninguno" o nombre ambiguo). */
    public static function title(string $fullName, ?string $preference): ?string
    {
        return match ($preference) {
            'doctor' => 'Doctor',
            'doctora' => 'Doctora',
            'ninguno' => null,
            default => match (self::guess($fullName)) {
                'm' => 'Doctor',
                'f' => 'Doctora',
                default => null,
            },
        };
    }

    /** 'm', 'f' o null si no se puede saber. */
    public static function guess(string $fullName): ?string
    {
        $words = preg_split('/\s+/', Str::lower(Str::ascii(trim($fullName)))) ?: [];
        $first = preg_replace('/[^a-z]/', '', $words[0] ?? '');
        if ($first === '') {
            return null;
        }

        // Nombres compuestos conocidos ("José María" es masculino, "María José" femenino).
        $two = $first.' '.preg_replace('/[^a-z]/', '', $words[1] ?? '');
        if (in_array($two, self::MALE, true)) {
            return 'm';
        }

        if (in_array($first, self::FEMALE, true)) {
            return 'f';
        }
        if (in_array($first, self::MALE, true)) {
            return 'm';
        }

        return match (true) {
            str_ends_with($first, 'a') => 'f',
            str_ends_with($first, 'o') => 'm',
            default => null,
        };
    }

    public static function firstName(string $fullName): string
    {
        return Str::title(explode(' ', trim($fullName))[0] ?? '');
    }
}
