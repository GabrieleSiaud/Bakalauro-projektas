
import { useEffect, useState } from "react";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import { Link } from "react-router-dom";
import "../styles/App.css";
import "../styles/user.css";

interface Testas {
    id: number;
    pavadinimas: string;
    dalykas: string;
}

function StudentMain() {
    const { naudotojas, kraunama } = useNaudotojas();

    const [naujausiasTestas, setNaujausiasTestas] = useState<Testas | null>(null);
    const [testasKraunamas, setTestasKraunamas] = useState(true);

    useEffect(() => {
        const gautiNaujausiaTesta = async () => {
            try {
                const response = await fetch("/api/tests", {
                    method: "GET",
                    credentials: "include",
                });

                if (!response.ok) {
                    throw new Error("Nepavyko gauti testų");
                }

                const data: Testas[] = await response.json();

                if (data.length > 0) {
                    const surikiuotiTestai = [...data].sort(
                        (a, b) => b.id - a.id
                    );

                    setNaujausiasTestas(surikiuotiTestai[0]);
                }
            } catch (error) {
                console.error("Klaida gaunant naujausią testą:", error);
            } finally {
                setTestasKraunamas(false);
            }
        };

        gautiNaujausiaTesta();
    }, []);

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
                        to="/student"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Pagrindinis
                    </Link>

                    <Link to="/theoryRead" className="menu-link" style={{ fontWeight: "bold" }}>
                        Teorinė medžiaga
                    </Link>

                    <Link to="/testRead" className="menu-link" style={{ fontWeight: "bold" }}>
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

                <div className="student-content">
                    <section className="student-section">
                        <div className="student-row">
                            <div className="student-card">
                                <h2>Tęsti mokymąsi</h2>
                                <h3>Teorinė medžiaga</h3>
                                <p>
                                    Tęskite mokymąsi ir peržiūrėkite mokomąją
                                    medžiagą.
                                </p>
                                <Link to="/theoryRead">
                                    Peržiūrėti medžiagą →
                                </Link>
                            </div>
                        </div>
                    </section>

                    <section className="student-section">
                        <div className="student-row">
                            <div className="student-card">
                                <h2>Rekomenduojami testai</h2>

                                {testasKraunamas ? (
                                    <p>Įkeliami testai...</p>
                                ) : naujausiasTestas ? (
                                    <>
                                        <h3>{naujausiasTestas.pavadinimas}</h3>

                                        <p>
                                            Dalykas: {naujausiasTestas.dalykas}
                                        </p>

                                        <Link to="/testRead">
                                            Peržiūrėti testą →
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        <h3>Naujų testų nėra</h3>
                                        <p>
                                            Šiuo metu dar nėra sukurtų testų.
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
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

export default StudentMain;
