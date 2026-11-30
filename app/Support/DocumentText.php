<?php

namespace App\Support;

use PharData;
use Smalot\PdfParser\Parser;
use Throwable;

/**
 * Extrae el texto de un archivo subido para que el Dr. Molaris lo pueda leer.
 * Soporta PDF (con texto, no escaneado), Word (.docx), PowerPoint (.pptx) y texto plano.
 * Los .docx/.pptx se abren con PharData porque el PHP de Laragon no trae la extensión zip.
 */
class DocumentText
{
    private const MAX_CHARS = 200_000;

    public static function extract(string $path, string $extension): ?string
    {
        try {
            $text = match (strtolower($extension)) {
                'pdf' => (new Parser)->parseFile($path)->getText(),
                'docx' => self::fromOffice($path, '#^word/document\.xml$#'),
                'pptx' => self::fromOffice($path, '#^ppt/slides/slide\d+\.xml$#'),
                'txt', 'md', 'csv' => file_get_contents($path),
                default => null,
            };
        } catch (Throwable $e) {
            report($e);

            return null;
        }

        if ($text === null) {
            return null;
        }

        $text = mb_convert_encoding($text, 'UTF-8', 'UTF-8, ISO-8859-1');
        $text = trim(preg_replace(["/[ \t]+/u", "/\n{3,}/u"], [' ', "\n\n"], $text));

        return $text !== '' ? mb_substr($text, 0, self::MAX_CHARS) : null;
    }

    /** Lee los XML internos de un archivo de Office y deja solo el texto, un párrafo por línea. */
    private static function fromOffice(string $path, string $pattern): ?string
    {
        // PharData identifica el formato por la extensión: se trabaja sobre una copia .zip.
        $zip = tempnam(sys_get_temp_dir(), 'doc').'.zip';
        copy($path, $zip);

        try {
            $parts = [];
            $archive = new PharData($zip);
            foreach (new \RecursiveIteratorIterator($archive) as $file) {
                $name = str_replace('\\', '/', substr($file->getPathname(), strlen('phar://'.str_replace('\\', '/', $zip)) + 1));
                if (preg_match($pattern, $name)) {
                    $parts[$name] = file_get_contents($file->getPathname());
                }
            }
            unset($archive);
        } finally {
            @unlink($zip);
        }

        // Las diapositivas en orden numérico (slide2 antes que slide10).
        uksort($parts, 'strnatcmp');

        $text = collect($parts)->map(function (string $xml) {
            $xml = preg_replace('#</(w:p|a:p)>#', "\n", $xml);
            $xml = preg_replace('#<(w:tab|w:br)[^>]*/>#', ' ', $xml);

            return html_entity_decode(strip_tags($xml), ENT_QUOTES | ENT_XML1, 'UTF-8');
        })->implode("\n\n");

        return $text;
    }
}
