
import { useEffect, useState } from "react";
import "../styles/App.css";
import "../styles/user.css";
import { Link } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";

interface TeacherTheoryItem {
    id: number;
    dalykas: string;
    pavadinimas: string;
}

interface TeacherTestItem {
    id: number;
    dalykas: string;
    pavadinimas: string;
    aprasymas: string;
    klausimu_skaicius: number;
}

interface TeacherContentResponse {
    teorijos: TeacherTheoryItem[];
    testai: TeacherTestItem[];
}

interface TeacherActivity {
    tipas: string;
    mokinio_vardas: string;
    pavadinimas: string;
    dalykas: string;
    surinkti_taskai: number | null;
    max_taskai: number | null;
    statusas: string;
    data: string;
}

function TeacherMain() {
    const { naudotojas, kraunama } = useNaudotojas();

    const [teorijos, setTeorijos] = useState<TeacherTheoryItem[]>([]);
    const [testai, setTestai] = useState<TeacherTestItem[]>([]);
    const [turinysKraunamas, setTurinysKraunamas] = useState(true);
    const [veiklos, setVeiklos] = useState<TeacherActivity[]>([]);

    useEffect(() => {
        const gautiDuomenis = async () => {
            try {
                // Gaunamas mokytojo sukurtas turinys
                const response = await fetch(
                    "http://localhost:8080/api/teacherContent",
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                if (!response.ok) {
                    throw new Error("Nepavyko gauti mokytojo turinio");
                }

                const data: TeacherContentResponse = await response.json();

                setTeorijos(data.teorijos || []);
                setTestai(data.testai || []);

                // Gaunami mokinių rezultatai
                const resultsResponse = await fetch(
                    "http://localhost:8080/api/teacherResults",
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                if (!resultsResponse.ok) {
                    throw new Error("Nepavyko gauti mokinių rezultatų");
                }

                const resultsData = await resultsResponse.json();

                setVeiklos(resultsData.veiklos || []);

            } catch (error) {
                console.error("Mokytojo duomenų klaida:", error);
            } finally {
                setTurinysKraunamas(false);
            }
        };

        if (naudotojas) {
            gautiDuomenis();
        }
    }, [naudotojas]);

    if (kraunama || !naudotojas) {
        return <p>Įkeliama profilio informacija...</p>;
    }

    return (
        <>
            <header className="header">
                <Link to="/" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p className="greetings">
                    Sveiki sugrįžę, {naudotojas.vardas}!
                </p>
            </header>

            <main className="dashboard">
                <aside className="side-menu">
                    <Link
                        to="/teacher"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Pagrindinis
                    </Link>

                    <Link
                        to="/theoryCreate"
                        className="menu-link"
                        style={{ fontWeight: "bold" }}
                    >
                        Nauja teorinė medžiaga +
                    </Link>

                    <Link
                        to="/testCreate"
                        className="menu-link"
                        style={{ fontWeight: "bold" }}
                    >
                        Naujas testas +
                    </Link>

                    <Link to="/profile" className="menu-link">
                        Profilis
                    </Link>

                    <Link
                        to="/"
                        className="menu-link"
                        style={{ color: "red" }}
                    >
                        Atsijungti
                    </Link>
                </aside>

                <section className="results">
                    <h2>Rezultatų apžvalga</h2>

                    <p className="results-description">
                        Čia galite stebėti mokinių mokymosi rezultatus
                        ir jų pažangą.
                    </p>

                    <div className="students">
                        <h3>Mokinių veikla</h3>

                        {turinysKraunamas ? (
                            <p>Įkeliami rezultatai...</p>
                        ) : veiklos.length === 0 ? (
                            <p>Kol kas mokiniai neatliko testų ir neperžiūrėjo teorijos.</p>
                        ) : (
                            <div className="teacher-activity-list">

                                {veiklos.map((veikla, index) => (
                                    <div className="teacher-activity-item" key={index}>

                                        <div className="activity-info">
                                            <h4>{veikla.mokinio_vardas}</h4>

                                            <p>
                                                {veikla.dalykas} – {veikla.pavadinimas}
                                            </p>

                                            <span>
                            {veikla.tipas}
                        </span>
                                        </div>

                                        <div className="activity-result">

                                            {veikla.tipas === "Testas" ? (
                                                <>
                                                    <strong>
                                                        {veikla.surinkti_taskai} / {veikla.max_taskai} tšk.
                                                    </strong>

                                                    <p>{veikla.statusas}</p>
                                                </>
                                            ) : (
                                                <strong>Teorija peržiūrėta</strong>
                                            )}

                                            <small>
                                                {new Date(veikla.data).toLocaleString("lt-LT")}
                                            </small>

                                        </div>

                                    </div>
                                ))}

                            </div>
                        )}
                    </div>
                </section>

                <section className="containers">

                    <div className="stat-card">
                        <p>Sukurti testai</p>
                        <h3>
                            {turinysKraunamas ? "..." : testai.length}
                        </h3>
                    </div>

                    <div className="stat-card">
                        <p>Sukurta teorinė medžiaga</p>
                        <h3>
                            {turinysKraunamas ? "..." : teorijos.length}
                        </h3>
                    </div>

                </section>
            </main>

            <footer className="footer">
                <Link to="/" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p>© 2026 Šaltinis. Mokykis ir siek daugiau.</p>
            </footer>
        </>
    );
}

export default TeacherMain;
