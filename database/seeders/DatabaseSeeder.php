<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Datos de demostración para presentar la app.
 * Usuario: demo@stu-dent.test · Contraseña: password
 * Ejecutar: php artisan migrate:fresh --seed
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::updateOrCreate(
            ['email' => 'demo@stu-dent.test'],
            ['name' => 'Estudiante Demo', 'password' => 'password', 'email_verified_at' => now()],
        );

        // Limpia datos previos del usuario demo para poder re-ejecutar el seeder.
        $user->events()->delete();
        $user->studySessions()->delete();
        $user->decks()->delete();

        $monday = today()->startOfWeek();

        // Horario semanal de clases y clínicas (4 semanas).
        $weekly = [
            ['Anatomía Dental', 'clase', 0, '08:00', '10:00', 'Aula 204'],
            ['Clínica de Operatoria Dental', 'clinica', 1, '09:00', '13:00', 'Clínica 3'],
            ['Farmacología', 'clase', 2, '11:00', '13:00', 'Aula 110'],
            ['Clínica de Periodoncia', 'clinica', 3, '14:00', '18:00', 'Clínica 1'],
            ['Radiología Oral', 'clase', 4, '08:00', '10:00', 'Laboratorio de Rx'],
        ];
        foreach (range(0, 3) as $week) {
            foreach ($weekly as [$title, $type, $day, $start, $end, $place]) {
                $date = $monday->copy()->addWeeks($week)->addDays($day)->toDateString();
                $user->events()->create([
                    'title' => $title,
                    'type' => $type,
                    'starts_at' => "$date $start",
                    'ends_at' => "$date $end",
                    'location' => $place,
                    'reminder_minutes' => $type === 'clinica' ? 60 : 30,
                    'notes' => $type === 'clinica' ? 'Llevar instrumental esterilizado, bata y equipo de protección.' : null,
                ]);
            }
        }
        $user->events()->create([
            'title' => 'Examen parcial de Farmacología',
            'type' => 'examen',
            'starts_at' => today()->addDays(9)->setTime(11, 0),
            'ends_at' => today()->addDays(9)->setTime(13, 0),
            'location' => 'Aula 110',
            'reminder_minutes' => 1440,
        ]);

        // Sesiones de estudio de los últimos días.
        $subjects = ['Anatomía Dental', 'Farmacología', 'Periodoncia', 'Radiología Oral'];
        foreach (range(1, 6) as $daysAgo) {
            foreach (range(1, rand(1, 3)) as $i) {
                $user->studySessions()->create([
                    'subject' => $subjects[array_rand($subjects)],
                    'mode' => ['pomodoro', 'libre', 'examen'][array_rand([0, 1, 2])],
                    'duration_seconds' => rand(20, 60) * 60,
                    'started_at' => today()->subDays($daysAgo)->setTime(rand(9, 20), 0),
                ]);
            }
        }

        // Mazos de flashcards.
        $decks = [
            ['Anatomía dental', 'Anatomía', 'teal', [
                ['¿Cuántas raíces tiene el primer molar superior?', 'Tres: mesiovestibular, distovestibular y palatina.'],
                ['¿Cuántos dientes tiene la dentición permanente?', '32 dientes (incluyendo terceros molares).'],
                ['¿Cuántos dientes tiene la dentición temporal?', '20 dientes.'],
                ['¿Qué diente suele tener la raíz más larga?', 'El canino superior.'],
                ['¿Cuál es el sistema de numeración dental de la FDI?', 'Sistema de dos dígitos: el primero indica el cuadrante y el segundo el diente.'],
            ]],
            ['Farmacología odontológica', 'Farmacología', 'violet', [
                ['Dosis máxima de lidocaína al 2% con epinefrina', '7 mg/kg, sin exceder 500 mg.'],
                ['Antibiótico de primera elección en infecciones odontogénicas', 'Amoxicilina.'],
                ['Alternativa en pacientes alérgicos a penicilina', 'Clindamicina (o azitromicina).'],
                ['¿Qué analgésico se evita en pacientes con úlcera gástrica?', 'Los AINEs (p. ej. ibuprofeno); se prefiere paracetamol.'],
            ]],
            ['Periodoncia', 'Periodoncia', 'rose', [
                ['¿Cuál es la profundidad normal del surco gingival?', '1 a 3 mm.'],
                ['¿Qué mide el nivel de inserción clínica?', 'La distancia de la unión cemento-esmalte al fondo de la bolsa.'],
                ['Principal bacteria asociada a periodontitis', 'Porphyromonas gingivalis.'],
            ]],
        ];
        foreach ($decks as [$name, $subject, $color, $cards]) {
            $deck = $user->decks()->create(['name' => $name, 'subject' => $subject, 'color' => $color]);
            foreach ($cards as [$front, $back]) {
                $deck->flashcards()->create(['front' => $front, 'back' => $back]);
            }
        }
    }
}
