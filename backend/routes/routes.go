package routes

import (
	"vbe-platform/backend/handlers"

	"github.com/go-chi/chi/v5"
)

func SetupRoutes(h *handlers.Handler) *chi.Mux {
	r := chi.NewRouter()

	r.Post("/api/register", h.Register)
	r.Post("/api/login", h.Login)
	r.Get("/api/me", h.Me)
	r.Post("/api/theoryCreate", h.CreateTheory)
	r.Post("/api/tests", h.CreateTest)
	r.Get("/api/teacherContent", h.GetTeacherContent)
	r.Get("/api/theories", h.GetTheories)
	r.Get("/api/tests", h.GetTests)
	r.Get("/api/tests/{id}", h.GetTestQuestions)
	r.Post("/api/tests/{id}/submit", h.SubmitTest)
	r.Get("/api/progress", h.GetProgress)
	r.Post("/api/theories/{id}/read", h.MarkTheoryRead)
	r.Get("/api/teacherResults", h.GetTeacherResults)
	r.Get("/api/teachers", h.SearchTeachers)
	r.Post("/api/teachers/{id}/follow", h.FollowTeacher)
	r.Delete("/api/teachers/{id}/follow", h.UnfollowTeacher)
	r.Get("/api/teachers/{id}", h.GetTeacherProfile)

	return r
}
