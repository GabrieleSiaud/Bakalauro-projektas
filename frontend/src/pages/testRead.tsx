
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/read.css";

interface Testas {
    id: number;
    dalykas: string;
    pavadinimas: string;
    aprasymas: string;
    vardas: string;
    pavarde: string;
}

function TestRead() {
    const { naudotojas, kraunama: profilioKraunama } = useNaudotojas();

    const [testai, setTestai] = useState<Testas[]>([]);
    const [pasirinktasDalykas, setPasirinktasDalykas] = useState("Visi");

    const [kraunama, setKraunama] = useState(true);
    const [klaida, setKlaida] = useState("");

    // Gaunami visi testai.
    useEffect(() => {
        const gautiTestus = async () => {
            try {
                const response = await fetch("/api/tests", {
                    method: "GET",
                    credentials: "include",
                });

                if (!response.ok) {
                    throw new Error("Nepavyko gauti testų.");
                }

                const data: Testas[] = await response.json();
                setTestai(data || []);
            } catch (error) {
                console.error("TESTŲ GAVIMO KLAIDA:", error);

                setKlaida(
                    error instanceof Error
                        ? error.message
                        : "Įvyko klaida."
                );
            } finally {
                setKraunama(false);
            }
        };

        if (naudotojas) {
            gautiTestus();
        }
    }, [naudotojas]);

    // Galimi dalykų filtrai.
    const dalykai = [
        "Visi",
        "Matematika",
        "Informatika",
        "Lietuvių kalba",
        "Anglų kalba",
        "Istorija",
        "Biologija",
        "Fizika",
        "Chemija",
        "Kitas",
    ];

    // Filtruojami testai pagal dalyką.
    const filtruotiTestai = testai.filter(
        (testas) =>
            pasirinktasDalykas === "Visi" ||
            testas.dalykas === pasirinktasDalykas
    );

    if (profilioKraunama || !naudotojas) {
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
                    <Link to="/student" className="menu-link">
                        Pagrindinis
                    </Link>

                    <Link to="/theoryRead" className="menu-link">
                        Teorinė medžiaga
                    </Link>

                    <Link
                        to="/testRead"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Testai
                    </Link>

                    <Link to="/progress" className="menu-link">
                        Pažangos stebėjimas
                    </Link>

                    <Link to="/search" className="menu-link">
                        Mokytojai
                    </Link>

                    <Link to="/profile" className="menu-link">
                        Profilis
                    </Link>

                    <Link to="/" className="menu-link logout">
                        Atsijungti
                    </Link>
                </aside>

                <section className="theory-container">
                    <h1 className="read-title">Testai</h1>

                    <div className="theory-filters">
                        <span>Filtruoti pagal dalyką:</span>

                        {dalykai.map((dalykas) => (
                            <button
                                key={dalykas}
                                className={`theory-filter-button ${
                                    pasirinktasDalykas === dalykas
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() =>
                                    setPasirinktasDalykas(dalykas)
                                }
                            >
                                {dalykas}
                            </button>
                        ))}
                    </div>

                    {kraunama ? (
                        <p>Kraunami testai...</p>
                    ) : klaida ? (
                        <p className="theory-error">{klaida}</p>
                    ) : filtruotiTestai.length === 0 ? (
                        <p>
                            {pasirinktasDalykas === "Visi"
                                ? "Testų dar nėra."
                                : "Šiam dalykui testų dar nėra."}
                        </p>
                    ) : (
                        <div className="theory-list">
                            {filtruotiTestai.map((testas) => (
                                <div
                                    className="theory-card"
                                    key={testas.id}
                                >
                                    <div className="theory-content">
                                        <span>{testas.dalykas}</span>

                                        <h2>{testas.pavadinimas}</h2>

                                        <p>
                                            {testas.aprasymas ||
                                                "Testo aprašymas nepateiktas."}
                                        </p>

                                        <p>
                                            Mokytojas: {testas.vardas}{" "}
                                            {testas.pavarde}
                                        </p>

                                        <Link
                                            to={`/test/${testas.id}`}
                                            className="theory-filter-button active"
                                        >
                                            Atlikti testą →
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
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

export default TestRead;
