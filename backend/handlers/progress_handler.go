package handlers

import (
	"encoding/json"
	"net/http"
	"time"
)

type ProgressData struct {
	AtliktiTestai        int                `json:"atliktiTestai"`
	IslaikytiTestai      int                `json:"islaikytiTestai"`
	NeislaikytiTestai    int                `json:"neislaikytiTestai"`
	PerskaitytaTeorija   int                `json:"perskaitytaTeorija"`
	VisaTeorija          int                `json:"visaTeorija"`
	Vidurkis             float64            `json:"vidurkis"`
	GeriausiasRezultatas float64            `json:"geriausiasRezultatas"`
	TeisingiAtsakymai    int                `json:"teisingiAtsakymai"`
	NeteisingiAtsakymai  int                `json:"neteisingiAtsakymai"`
	Dalykai              []DalykoPazanga    `json:"dalykai"`
	PaskutiniaiTestai    []PaskutinisTestas `json:"paskutiniaiTestai"`
}

type DalykoPazanga struct {
	Dalykas            string  `json:"dalykas"`
	AtliktiTestai      int     `json:"atliktiTestai"`
	Vidurkis           float64 `json:"vidurkis"`
	PerskaitytaTeorija int     `json:"perskaitytaTeorija"`
	VisaTeorija        int     `json:"visaTeorija"`
}

type PaskutinisTestas struct {
	ID             int64     `json:"id"`
	Pavadinimas    string    `json:"pavadinimas"`
	Dalykas        string    `json:"dalykas"`
	SurinktiTaskai int       `json:"surinktiTaskai"`
	MaxTaskai      int       `json:"maxTaskai"`
	Procentai      float64   `json:"procentai"`
	Statusas       string    `json:"statusas"`
	Data           time.Time `json:"data"`
}

func (h *Handler) GetProgress(w http.ResponseWriter, r *http.Request) {

	w.Header().Set("Content-Type", "application/json")

	userID, err := h.getTeacherID(r)

	if err != nil {
		http.Error(w, "Neprisijungęs naudotojas", http.StatusUnauthorized)
		return
	}

	var data ProgressData

	// 1. Bendra testų statistika

	err = h.DB.QueryRow(r.Context(), `
        SELECT
            COUNT(*),
            COUNT(*) FILTER (WHERE statusas = 'išlaikyta'),
            COUNT(*) FILTER (WHERE statusas = 'neišlaikyta'),

            COALESCE(
                ROUND(
                    AVG(
                        surinkti_taskai::NUMERIC * 100
                        / NULLIF(max_taskai, 0)
                    ),
                    1
                ),
                0
            ),

            COALESCE(
                MAX(
                    ROUND(
                        surinkti_taskai::NUMERIC * 100
                        / NULLIF(max_taskai, 0),
                        1
                    )
                ),
                0
            )

        FROM testu_bandymai
        WHERE naudotojo_id = $1
    `, userID).Scan(
		&data.AtliktiTestai,
		&data.IslaikytiTestai,
		&data.NeislaikytiTestai,
		&data.Vidurkis,
		&data.GeriausiasRezultatas,
	)

	if err != nil {
		http.Error(w, "Nepavyko gauti testų statistikos", http.StatusInternalServerError)
		return
	}

	// 2. Teorijos statistika

	err = h.DB.QueryRow(r.Context(), `
        SELECT
            COUNT(*) FILTER (
                WHERE tp.perziura = TRUE
            ),
            COUNT(*)

        FROM teorija t

        JOIN pamoka p
            ON p.id = t.pamokos_id

        JOIN naudotojas n
            ON n.id = p.naudotojo_id

        LEFT JOIN teorijos_perziura tp
            ON tp.teorijos_id = t.id
            AND tp.naudotojo_id = $1

        WHERE n.role = 'mokytojas'
    `, userID).Scan(
		&data.PerskaitytaTeorija,
		&data.VisaTeorija,
	)

	if err != nil {
		http.Error(w, "Nepavyko gauti teorijos statistikos", http.StatusInternalServerError)
		return
	}

	// 3. Teisingi ir neteisingi atsakymai

	err = h.DB.QueryRow(r.Context(), `
        SELECT
            COUNT(*) FILTER (
                WHERE ma.variantas = k.atsakymas
            ),

            COUNT(*) FILTER (
                WHERE ma.variantas <> k.atsakymas
            )

        FROM mokinio_atsakymai ma

        JOIN testu_bandymai tb
            ON tb.id = ma.bandymo_id

        JOIN klausimai k
            ON k.id = ma.klausimo_id

        WHERE tb.naudotojo_id = $1
    `, userID).Scan(
		&data.TeisingiAtsakymai,
		&data.NeteisingiAtsakymai,
	)

	if err != nil {
		http.Error(w, "Nepavyko gauti atsakymų statistikos", http.StatusInternalServerError)
		return
	}

	// 4. Pažanga pagal dalykus

	data.Dalykai = []DalykoPazanga{}

	rows, err := h.DB.Query(r.Context(), `
        WITH testu_statistika AS (
            SELECT
                p.dalykas,
                COUNT(tb.id) AS atlikti_testai,

                COALESCE(
                    ROUND(
                        AVG(
                            tb.surinkti_taskai::NUMERIC * 100
                            / NULLIF(tb.max_taskai, 0)
                        ),
                        1
                    ),
                    0
                ) AS vidurkis

            FROM pamoka p

            JOIN naudotojas n
                ON n.id = p.naudotojo_id

            LEFT JOIN testas te
                ON te.pamokos_id = p.id

            LEFT JOIN testu_bandymai tb
                ON tb.testo_id = te.id
                AND tb.naudotojo_id = $1

            WHERE n.role = 'mokytojas'

            GROUP BY p.dalykas
        ),

        teorijos_statistika AS (
            SELECT
                p.dalykas,

                COUNT(t.id) FILTER (
                    WHERE tp.perziura = TRUE
                ) AS perskaityta_teorija,

                COUNT(t.id) AS visa_teorija

            FROM pamoka p

            JOIN naudotojas n
                ON n.id = p.naudotojo_id

            LEFT JOIN teorija t
                ON t.pamokos_id = p.id

            LEFT JOIN teorijos_perziura tp
                ON tp.teorijos_id = t.id
                AND tp.naudotojo_id = $1

            WHERE n.role = 'mokytojas'

            GROUP BY p.dalykas
        )

        SELECT
            ts.dalykas,
            ts.atlikti_testai,
            ts.vidurkis,
            COALESCE(th.perskaityta_teorija, 0),
            COALESCE(th.visa_teorija, 0)

        FROM testu_statistika ts

        LEFT JOIN teorijos_statistika th
            ON th.dalykas = ts.dalykas

        ORDER BY ts.dalykas
    `, userID)

	if err != nil {
		http.Error(w, "Nepavyko gauti dalykų statistikos", http.StatusInternalServerError)
		return
	}

	for rows.Next() {
		var d DalykoPazanga

		if err := rows.Scan(
			&d.Dalykas,
			&d.AtliktiTestai,
			&d.Vidurkis,
			&d.PerskaitytaTeorija,
			&d.VisaTeorija,
		); err != nil {
			rows.Close()
			http.Error(w, "Nepavyko nuskaityti dalykų statistikos", http.StatusInternalServerError)
			return
		}

		data.Dalykai = append(data.Dalykai, d)
	}

	if err := rows.Err(); err != nil {
		rows.Close()
		http.Error(w, "Klaida skaitant dalykų statistiką", http.StatusInternalServerError)
		return
	}

	rows.Close()

	// 5. Paskutiniai penki atlikti testai

	data.PaskutiniaiTestai = []PaskutinisTestas{}

	rows, err = h.DB.Query(r.Context(), `
        SELECT
            tb.id,
            te.pavadinimas,
            p.dalykas,
            tb.surinkti_taskai,
            tb.max_taskai,

            COALESCE(
                ROUND(
                    tb.surinkti_taskai::NUMERIC * 100
                    / NULLIF(tb.max_taskai, 0),
                    1
                ),
                0
            ),

            tb.statusas,
            tb.pradetas

        FROM testu_bandymai tb

        JOIN testas te
            ON te.id = tb.testo_id

        JOIN pamoka p
            ON p.id = te.pamokos_id

        WHERE tb.naudotojo_id = $1

        ORDER BY tb.pradetas DESC

        LIMIT 5
    `, userID)

	if err != nil {
		http.Error(w, "Nepavyko gauti paskutinių testų", http.StatusInternalServerError)
		return
	}

	for rows.Next() {
		var t PaskutinisTestas

		if err := rows.Scan(
			&t.ID,
			&t.Pavadinimas,
			&t.Dalykas,
			&t.SurinktiTaskai,
			&t.MaxTaskai,
			&t.Procentai,
			&t.Statusas,
			&t.Data,
		); err != nil {
			rows.Close()
			http.Error(w, "Nepavyko nuskaityti paskutinių testų", http.StatusInternalServerError)
			return
		}

		data.PaskutiniaiTestai = append(data.PaskutiniaiTestai, t)
	}

	if err := rows.Err(); err != nil {
		rows.Close()
		http.Error(w, "Klaida skaitant paskutinius testus", http.StatusInternalServerError)
		return
	}

	rows.Close()

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(data)
}
