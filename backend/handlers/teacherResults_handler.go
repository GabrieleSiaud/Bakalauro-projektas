package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"time"
)

type TeacherActivity struct {
	Tipas          string    `json:"tipas"`
	MokinioVardas  string    `json:"mokinio_vardas"`
	Pavadinimas    string    `json:"pavadinimas"`
	Dalykas        string    `json:"dalykas"`
	SurinktiTaskai *int      `json:"surinkti_taskai"`
	MaxTaskai      *int      `json:"max_taskai"`
	Statusas       string    `json:"statusas"`
	Data           time.Time `json:"data"`
}

type TeacherResultsResponse struct {
	Veiklos []TeacherActivity `json:"veiklos"`
}

func (h *Handler) GetTeacherResults(w http.ResponseWriter, r *http.Request) {
	teacherID, err := h.getTeacherID(r)
	if err != nil {
		log.Println("MOKYTOJO ID KLAIDA:", err)

		testError(
			w,
			http.StatusUnauthorized,
			"Neprisijungęs naudotojas",
		)
		return
	}

	query := `
		SELECT
			'Testas' AS tipas,
			u.vardas || ' ' || u.pavarde AS mokinio_vardas,
			t.pavadinimas,
			p.dalykas,
			tb.surinkti_taskai,
			tb.max_taskai,
			tb.statusas,
			tb.pradetas AS data
		FROM testu_bandymai tb
		JOIN testas t ON t.id = tb.testo_id
		JOIN pamoka p ON p.id = t.pamokos_id
		JOIN naudotojas u ON u.id = tb.naudotojo_id
		WHERE p.naudotojo_id = $1
		  AND tb.statusas IN ('išlaikytas', 'neišlaikyta')

		UNION ALL

		SELECT
			'Teorija' AS tipas,
			u.vardas || ' ' || u.pavarde AS mokinio_vardas,
			th.pavadinimas,
			p.dalykas,
			NULL::integer AS surinkti_taskai,
			NULL::integer AS max_taskai,
			'Peržiūrėta' AS statusas,
			tp.perziuros_data AS data
		FROM teorijos_perziura tp
		JOIN teorija th ON th.id = tp.teorijos_id
		JOIN pamoka p ON p.id = th.pamokos_id
		JOIN naudotojas u ON u.id = tp.naudotojo_id
		WHERE p.naudotojo_id = $1
		  AND tp.perziura = TRUE

		ORDER BY data DESC
	`

	rows, err := h.DB.Query(r.Context(), query, teacherID)
	if err != nil {
		log.Println("Mokytojo rezultatų klaida:", err)
		http.Error(w, "Nepavyko gauti mokinių rezultatų", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	veiklos := []TeacherActivity{}

	for rows.Next() {
		var v TeacherActivity

		err := rows.Scan(
			&v.Tipas,
			&v.MokinioVardas,
			&v.Pavadinimas,
			&v.Dalykas,
			&v.SurinktiTaskai,
			&v.MaxTaskai,
			&v.Statusas,
			&v.Data,
		)

		if err != nil {
			log.Println("Rezultatų nuskaitymo klaida:", err)
			http.Error(w, "Nepavyko nuskaityti rezultatų", http.StatusInternalServerError)
			return
		}

		veiklos = append(veiklos, v)
	}

	if err := rows.Err(); err != nil {
		log.Println("Rezultatų eilučių klaida:", err)
		http.Error(w, "Nepavyko gauti rezultatų", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(TeacherResultsResponse{
		Veiklos: veiklos,
	})
}
