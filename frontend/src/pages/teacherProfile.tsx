
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/profile.css";
import "../styles/user.css";

interface TeorijaItem {
    id: number;
    dalykas: string;
    pavadinimas: string;
}

interface TestasItem {
    id: number;
    dalykas: string;
    pavadinimas: string;
    aprasymas: string;
    klausimu_skaicius: number;
}

interface TeacherProfileData {
    id: number;
    vardas: string;
    pavarde: string;
    sekamas: boolean;
    teorijos: TeorijaItem[];
    testai: TestasItem[];
}

function TeacherProfile() {
    const { id } = useParams();
    const { naudotojas, kraunama } = useNaudotojas();

    const [mokytojas, setMokytojas] =
        useState<TeacherProfileData | null>(null);

    const [profilisKraunamas, setProfilisKraunamas] = useState(true);
    const [sekimasKraunamas, setSekimasKraunamas] = useState(false);
    const [klaida, setKlaida] = useState("");

    useEffect(() => {
        if (!naudotojas || !id) return;

        let cancelled = false;

        const gautiProfili = async () => {
            setProfilisKraunamas(true);
            setKlaida("");

            try {
                const response = await fetch(
                    `http://localhost:8080/api/teachers/${id}`,
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                if (!response.ok) {
                    throw new Error(
                        response.status === 404
                            ? "Mokytojas nerastas."
                            : "Nepavyko gauti mokytojo profilio."
                    );
                }

                const data: TeacherProfileData = await response.json();

                if (!cancelled) {
                    setMokytojas(data);
                }
            } catch (error) {
                console.error("Mokytojo profilio klaida:", error);

                if (!cancelled) {
                    setKlaida(
                        error instanceof Error
                            ? error.message
                            : "Nepavyko užkrauti profilio."
                    );
                }
            } finally {
                if (!cancelled) {
                    setProfilisKraunamas(false);
                }
            }
        };

        gautiProfili();

        return () => {
            cancelled = true;
        };
    }, [naudotojas, id]);

    const keistiSekima = async () => {
        if (!mokytojas) return;

        setSekimasKraunamas(true);
        setKlaida("");

        try {
            const response = await fetch(
                `http://localhost:8080/api/teachers/${mokytojas.id}/follow`,
                {
                    method: mokytojas.sekamas ? "DELETE" : "POST",
                    credentials: "include",
                }
            );

            if (!response.ok) {
                throw new Error("Nepavyko pakeisti mokytojo sekimo.");
            }

            setMokytojas({
                ...mokytojas,
                sekamas: !mokytojas.sekamas,
            });
        } catch (error) {
            console.error("Sekimo klaida:", error);
            setKlaida("Nepavyko pakeisti sekimo. Bandykite dar kartą.");
        } finally {
            setSekimasKraunamas(false);
        }
    };

    if (kraunama || profilisKraunamas) {
        return <p>Įkeliamas mokytojo profilis...</p>;
    }

    if (!naudotojas) {
        return <p>Norėdami peržiūrėti profilį, prisijunkite.</p>;
    }

    if (klaida && !mokytojas) {
        return (
            <main className="dashboard">
                <p>{klaida}</p>
                <Link to="/search">Grįžti į paiešką</Link>
            </main>
        );
    }

    if (!mokytojas) {
        return <p>Mokytojas nerastas.</p>;
    }

    const vardas = mokytojas.vardas || "";
    const pavarde = mokytojas.pavarde || "";

    return (
        <>
            <header className="header">
                <Link to="/student" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p className="greetings">
                    Sveiki sugrįžę, {naudotojas.vardas}!
                </p>
            </header>

            <main className="dashboard">
                <aside className="side-menu">
                    <Link to="/student" className="menu-link">
                        Pagrindinis
                    </Link>

                    <Link to="/theoryRead" className="menu-link">
                        Teorinė medžiaga
                    </Link>

                    <Link to="/testRead" className="menu-link">
                        Testai
                    </Link>

                    <Link to="/progress" className="menu-link">
                        Pažangos stebėjimas
                    </Link>

                    <Link
                        to="/search"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Paieška
                    </Link>

                    <Link to="/profile" className="menu-link">
                        Profilis
                    </Link>

                    <Link to="/" className="menu-link logout">
                        Atsijungti
                    </Link>
                </aside>

                <div className="profile-content">
                    <div className="profile-cover"></div>

                    <section className="profile-top">
                        <div className="profile-avatar">
                            {vardas.charAt(0).toUpperCase()}
                        </div>

                        <div className="profile-content-text">
                            <div className="profile-name">
                                <h1>{vardas} {pavarde}</h1>
                            </div>

                            <p>Mokytojas</p>

                            <button
                                className={
                                    mokytojas.sekamas
                                        ? "unfollow-button"
                                        : "follow-button"
                                }
                                onClick={keistiSekima}
                                disabled={sekimasKraunamas}
                            >
                                {sekimasKraunamas
                                    ? "Palaukite..."
                                    : mokytojas.sekamas
                                        ? "Nebesekti"
                                        : "Sekti"}
                            </button>
                        </div>
                    </section>

                    {klaida && (
                        <p className="search-error">{klaida}</p>
                    )}

                    <section className="profile-card">
                        <h2>Apie mokytoją</h2>

                        <p><strong>Vardas:</strong> {vardas}</p>
                        <p><strong>Pavardė:</strong> {pavarde}</p>
                        <p><strong>Paskyra:</strong> Mokytojas</p>
                    </section>

                    <section className="profile-card">
                        <h2>Kurta mokymosi medžiaga</h2>

                        {mokytojas.teorijos.length === 0 ? (
                            <p>Mokytojas dar nesukūrė teorinės medžiagos.</p>
                        ) : (
                            <div className="profile-post">
                                <h3>
                                    Teorinė medžiaga ({mokytojas.teorijos.length})
                                </h3>

                                <ul className="teacher-profile-list">
                                    {mokytojas.teorijos.map((t) => (
                                        <li key={t.id}>
                                            <Link
                                                to={`/theory/${t.id}`}
                                                className="teacher-content-link"
                                            >
                                                <strong>{t.pavadinimas}</strong>
                                                <span>{t.dalykas}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </section>

                    <section className="profile-card">
                        <h2>Sukurti testai</h2>

                        {mokytojas.testai.length === 0 ? (
                            <p>Mokytojas dar nesukūrė testų.</p>
                        ) : (
                            <div className="profile-post">
                                <h3>
                                    Testai ({mokytojas.testai.length})
                                </h3>

                                <ul className="teacher-profile-list">
                                    {mokytojas.testai.map((t) => (
                                        <li key={t.id}>
                                            <Link
                                                to={`/test/${t.id}`}
                                                className="teacher-content-link"
                                            >
                                                <strong>{t.pavadinimas}</strong>

                                               <span>
                                                    {t.dalykas} · Klausimų: {t.klausimu_skaicius}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </section>

                    <Link to="/search" className="back-link">
                        ← Grįžti į mokytojų paiešką
                    </Link>
                </div>
            </main>

            <footer className="footer">
                <Link to="/student" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p>© 2026 Šaltinis. Mokykis ir siek daugiau.</p>
            </footer>
        </>
    );
}

export default TeacherProfile;
