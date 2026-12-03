package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
)

type TeacherSearchItem struct {
	ID      int    `json:"id"`
	Vardas  string `json:"vardas"`
	Pavarde string `json:"pavarde"`
	Sekamas bool   `json:"sekamas"`
}

type TeacherSearchResponse struct {
	Mokytojai []TeacherSearchItem `json:"mokytojai"`
}

type TeacherProfileResponse struct {
	ID       int64               `json:"id"`
	Vardas   string              `json:"vardas"`
	Pavarde  string              `json:"pavarde"`
	Sekamas  bool                `json:"sekamas"`
	Teorijos []TeacherTheoryItem `json:"teorijos"`
	Testai   []TeacherTestItem   `json:"testai"`
}

// GET /api/teachers/{id}
// Gauti konkretaus mokytojo profilį.
func (h *Handler) GetTeacherProfile(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		testError(w, http.StatusMethodNotAllowed, "Leidžiamas tik GET metodas")
		return
	}

	mokinioID, err := h.getStudentID(r)
	if err != nil {
		testError(w, http.StatusUnauthorized, "Prisijungti gali tik mokinys")
		return
	}

	mokytojoID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || mokytojoID <= 0 {
		testError(w, http.StatusBadRequest, "Neteisingas mokytojo ID")
		return
	}

	result := TeacherProfileResponse{
		Teorijos: []TeacherTheoryItem{},
		Testai:   []TeacherTestItem{},
	}

	// Gaunama mokytojo informacija ir sekimo būsena.
	err = h.DB.QueryRow(
		r.Context(),
		`SELECT
            n.id,
            n.vardas,
            n.pavarde,
            EXISTS (
                SELECT 1
                FROM mokytoju_sekimas ms
                WHERE ms.mokinio_id = $1
                AND ms.mokytojo_id = n.id
            )
        FROM naudotojas n
        WHERE n.id = $2 AND n.role = 'mokytojas'`,
		mokinioID,
		mokytojoID,
	).Scan(
		&result.ID,
		&result.Vardas,
		&result.Pavarde,
		&result.Sekamas,
	)

	if err != nil {
		testError(w, http.StatusNotFound, "Mokytojas nerastas")
		return
	}

	// Gaunama mokytojo teorinė medžiaga.
	teorijosRows, err := h.DB.Query(
		r.Context(),
		`SELECT t.id, p.dalykas, p.pavadinimas
         FROM teorija t
         JOIN pamoka p ON p.id = t.pamokos_id
         WHERE p.naudotojo_id = $1
         ORDER BY t.id DESC`,
		mokytojoID,
	)

	if err != nil {
		log.Println("MOKYTOJO TEORIJOS KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko gauti teorijos")
		return
	}

	for teorijosRows.Next() {
		var t TeacherTheoryItem

		if err := teorijosRows.Scan(
			&t.ID,
			&t.Dalykas,
			&t.Pavadinimas,
		); err != nil {
			teorijosRows.Close()
			testError(w, http.StatusInternalServerError, "Nepavyko nuskaityti teorijos")
			return
		}

		result.Teorijos = append(result.Teorijos, t)
	}

	err = teorijosRows.Err()
	teorijosRows.Close()

	if err != nil {
		testError(w, http.StatusInternalServerError, "Nepavyko nuskaityti teorijos")
		return
	}

	// Gaunami mokytojo sukurti testai.
	testaiRows, err := h.DB.Query(
		r.Context(),
		`SELECT
            t.id,
            p.dalykas,
            t.pavadinimas,
            COALESCE(t.aprasymas, ''),
            COUNT(k.id)
         FROM testas t
         JOIN pamoka p ON p.id = t.pamokos_id
         LEFT JOIN klausimai k ON k.testo_id = t.id
         WHERE p.naudotojo_id = $1
         GROUP BY t.id, p.id
         ORDER BY t.id DESC`,
		mokytojoID,
	)

	if err != nil {
		log.Println("MOKYTOJO TESTŲ KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko gauti testų")
		return
	}
	defer testaiRows.Close()

	for testaiRows.Next() {
		var t TeacherTestItem

		if err := testaiRows.Scan(
			&t.ID,
			&t.Dalykas,
			&t.Pavadinimas,
			&t.Aprasymas,
			&t.KlausimuSkaicius,
		); err != nil {
			testError(w, http.StatusInternalServerError, "Nepavyko nuskaityti testų")
			return
		}

		result.Testai = append(result.Testai, t)
	}

	if err := testaiRows.Err(); err != nil {
		testError(w, http.StatusInternalServerError, "Nepavyko nuskaityti testų")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	json.NewEncoder(w).Encode(result)
}

// Patikrina prisijungusį mokinį.
func (h *Handler) getStudentID(r *http.Request) (int, error) {
	mokinioID, err := h.getTeacherID(r)
	if err != nil {
		return 0, err
	}

	var role string

	err = h.DB.QueryRow(
		r.Context(),
		`SELECT role FROM naudotojas WHERE id = $1`,
		mokinioID,
	).Scan(&role)

	if err != nil {
		return 0, err
	}

	if role != "mokinys" {
		return 0, http.ErrNoCookie
	}

	return mokinioID, nil
}

// GET /api/teachers?search=vardas
// Mokytojų paieška.
func (h *Handler) SearchTeachers(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		testError(w, http.StatusMethodNotAllowed, "Leidžiamas tik GET metodas")
		return
	}

	mokinioID, err := h.getStudentID(r)
	if err != nil {
		testError(w, http.StatusUnauthorized, "Prisijungti gali tik mokinys")
		return
	}

	paieska := strings.TrimSpace(r.URL.Query().Get("search"))

	result := TeacherSearchResponse{
		Mokytojai: []TeacherSearchItem{},
	}

	rows, err := h.DB.Query(
		r.Context(),
		`SELECT
            n.id,
            n.vardas,
            n.pavarde,
            EXISTS (
                SELECT 1
                FROM mokytoju_sekimas ms
                WHERE ms.mokinio_id = $1
                AND ms.mokytojo_id = n.id
            ) AS sekamas
        FROM naudotojas n
        WHERE n.role = 'mokytojas'
        AND (
            $2 = ''
            OR n.vardas ILIKE '%' || $2 || '%'
            OR n.pavarde ILIKE '%' || $2 || '%'
            OR (n.vardas || ' ' || n.pavarde) ILIKE '%' || $2 || '%'
        )
        ORDER BY n.vardas, n.pavarde`,
		mokinioID,
		paieska,
	)

	if err != nil {
		log.Println("MOKYTOJŲ PAIEŠKOS KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko gauti mokytojų")
		return
	}
	defer rows.Close()

	for rows.Next() {
		var mokytojas TeacherSearchItem

		err = rows.Scan(
			&mokytojas.ID,
			&mokytojas.Vardas,
			&mokytojas.Pavarde,
			&mokytojas.Sekamas,
		)

		if err != nil {
			log.Println("MOKYTOJO SKAITYMO KLAIDA:", err)
			testError(w, http.StatusInternalServerError, "Nepavyko gauti mokytojų")
			return
		}

		result.Mokytojai = append(result.Mokytojai, mokytojas)
	}

	if err = rows.Err(); err != nil {
		log.Println("MOKYTOJŲ ITERACIJOS KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko gauti mokytojų")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(result)
}

// POST /api/teachers/{id}/follow
// Pradėti sekti mokytoją.
func (h *Handler) FollowTeacher(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		testError(w, http.StatusMethodNotAllowed, "Leidžiamas tik POST metodas")
		return
	}

	mokinioID, err := h.getStudentID(r)
	if err != nil {
		testError(w, http.StatusUnauthorized, "Prisijungti gali tik mokinys")
		return
	}

	mokytojoID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil || mokytojoID <= 0 {
		testError(w, http.StatusBadRequest, "Neteisingas mokytojo ID")
		return
	}

	if mokinioID == mokytojoID {
		testError(w, http.StatusBadRequest, "Negalite sekti savęs")
		return
	}

	var role string

	err = h.DB.QueryRow(
		r.Context(),
		`SELECT role FROM naudotojas WHERE id = $1`,
		mokytojoID,
	).Scan(&role)

	if err != nil {
		testError(w, http.StatusNotFound, "Mokytojas nerastas")
		return
	}

	if role != "mokytojas" {
		testError(w, http.StatusBadRequest, "Galima sekti tik mokytojus")
		return
	}

	_, err = h.DB.Exec(
		r.Context(),
		`INSERT INTO mokytoju_sekimas (mokinio_id, mokytojo_id)
         VALUES ($1, $2)
         ON CONFLICT (mokinio_id, mokytojo_id) DO NOTHING`,
		mokinioID,
		mokytojoID,
	)

	if err != nil {
		log.Println("MOKYTOJO SEKIMO KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko sekti mokytojo")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	json.NewEncoder(w).Encode(map[string]string{
		"message": "Mokytojas pradėtas sekti",
	})
}

// DELETE /api/teachers/{id}/follow
// Nebesekti mokytojo.
func (h *Handler) UnfollowTeacher(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		testError(w, http.StatusMethodNotAllowed, "Leidžiamas tik DELETE metodas")
		return
	}

	mokinioID, err := h.getStudentID(r)
	if err != nil {
		testError(w, http.StatusUnauthorized, "Prisijungti gali tik mokinys")
		return
	}

	mokytojoID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil || mokytojoID <= 0 {
		testError(w, http.StatusBadRequest, "Neteisingas mokytojo ID")
		return
	}

	_, err = h.DB.Exec(
		r.Context(),
		`DELETE FROM mokytoju_sekimas
         WHERE mokinio_id = $1 AND mokytojo_id = $2`,
		mokinioID,
		mokytojoID,
	)

	if err != nil {
		log.Println("MOKYTOJO SEKIMO ŠALINIMO KLAIDA:", err)
		testError(w, http.StatusInternalServerError, "Nepavyko nebesekti mokytojo")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	json.NewEncoder(w).Encode(map[string]string{
		"message": "Mokytojo nebesekate",
	})
}
