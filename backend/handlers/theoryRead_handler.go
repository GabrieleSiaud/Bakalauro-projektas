package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

type TheoryReadItem struct {
	ID          int64  `json:"id"`
	Dalykas     string `json:"dalykas"`
	Pavadinimas string `json:"pavadinimas"`
	Turinys     string `json:"turinys"`
	Vardas      string `json:"vardas"`
	Pavarde     string `json:"pavarde"`
}

// Gauna visą mokiniui prieinamą teorinę medžiagą.
func (h *Handler) GetTheories(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		theoryError(w, http.StatusMethodNotAllowed, "Leidžiamas tik GET metodas")
		return
	}

	mokinysID, err := h.getTeacherID(r)
	if err != nil {
		theoryError(w, http.StatusUnauthorized, "Neprisijungęs naudotojas")
		return
	}

	// Patikrinama naudotojo rolė.
	var role string

	err = h.DB.QueryRow(
		r.Context(),
		"SELECT role FROM naudotojas WHERE id = $1",
		mokinysID,
	).Scan(&role)

	if err != nil {
		log.Println("NAUDOTOJO ROLĖS KLAIDA:", err)
		theoryError(w, http.StatusInternalServerError, "Nepavyko patikrinti naudotojo")
		return
	}

	if role != "mokinys" {
		theoryError(w, http.StatusForbidden, "Šis puslapis skirtas mokiniams")
		return
	}

	// Gaunama mokytojų sukurta teorinė medžiaga.
	rows, err := h.DB.Query(
		r.Context(),
		`
		SELECT
			t.id,
			p.dalykas,
			t.pavadinimas,
			t.turinys,
			n.vardas,
			n.pavarde
		FROM teorija t
		JOIN pamoka p ON p.id = t.pamokos_id
		JOIN naudotojas n ON n.id = p.naudotojo_id
		WHERE n.role = 'mokytojas'
		ORDER BY t.id DESC
		`,
	)

	if err != nil {
		log.Println("TEORIJOS NUSKAITYMO KLAIDA:", err)
		theoryError(w, http.StatusInternalServerError, "Nepavyko gauti teorinės medžiagos")
		return
	}
	defer rows.Close()

	teorijos := []TheoryReadItem{}

	for rows.Next() {
		var t TheoryReadItem

		err := rows.Scan(
			&t.ID,
			&t.Dalykas,
			&t.Pavadinimas,
			&t.Turinys,
			&t.Vardas,
			&t.Pavarde,
		)

		if err != nil {
			log.Println("TEORIJOS DUOMENŲ SKAITYMO KLAIDA:", err)
			theoryError(w, http.StatusInternalServerError, "Nepavyko nuskaityti teorijos")
			return
		}

		teorijos = append(teorijos, t)
	}

	if err := rows.Err(); err != nil {
		log.Println("TEORIJOS ITERACIJOS KLAIDA:", err)
		theoryError(w, http.StatusInternalServerError, "Nepavyko gauti teorinės medžiagos")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	if err := json.NewEncoder(w).Encode(teorijos); err != nil {
		log.Println("TEORIJOS JSON KLAIDA:", err)
	}
}

// Pažymi teoriją kaip perskaitytą.
func (h *Handler) MarkTheoryRead(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		theoryError(w, http.StatusMethodNotAllowed, "Leidžiamas tik POST metodas")
		return
	}

	// Gaunamas prisijungusio mokinio ID.
	mokinysID, err := h.getTeacherID(r)
	if err != nil {
		theoryError(w, http.StatusUnauthorized, "Neprisijungęs naudotojas")
		return
	}

	// Patikrinama mokinio rolė.
	var role string

	err = h.DB.QueryRow(
		r.Context(),
		"SELECT role FROM naudotojas WHERE id = $1",
		mokinysID,
	).Scan(&role)

	if err != nil {
		log.Println("NAUDOTOJO ROLĖS KLAIDA:", err)
		theoryError(w, http.StatusInternalServerError, "Nepavyko patikrinti naudotojo")
		return
	}

	if role != "mokinys" {
		theoryError(w, http.StatusForbidden, "Šis veiksmas skirtas mokiniams")
		return
	}

	// Gaunamas teorijos ID iš URL.
	teorijosID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)

	if err != nil || teorijosID <= 0 {
		theoryError(w, http.StatusBadRequest, "Neteisingas teorijos ID")
		return
	}

	// Įrašoma teorijos peržiūra.
	// Jei mokinys jau yra atidaręs šią teoriją, įrašas atnaujinamas.
	result, err := h.DB.Exec(
		r.Context(),
		`
		INSERT INTO teorijos_perziura
			(teorijos_id, naudotojo_id, perziura, perziuros_data)
		SELECT t.id, $2, TRUE, NOW()
		FROM teorija t
		WHERE t.id = $1
		ON CONFLICT (teorijos_id, naudotojo_id)
		DO UPDATE SET
			perziura = TRUE,
			perziuros_data = NOW()
		`,
		teorijosID,
		mokinysID,
	)

	if err != nil {
		log.Println("TEORIJOS PERŽIŪROS ĮRAŠYMO KLAIDA:", err)
		theoryError(w, http.StatusInternalServerError, "Nepavyko užskaityti teorijos peržiūros")
		return
	}

	// Patikrinama, ar tokia teorija egzistuoja.
	if result.RowsAffected() == 0 {
		theoryError(w, http.StatusNotFound, "Teorija nerasta")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	json.NewEncoder(w).Encode(map[string]string{
		"message": "Teorija užskaityta kaip perskaityta",
	})
}
