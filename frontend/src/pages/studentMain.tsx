
import { useEffect, useState } from "react";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import { Link } from "react-router-dom";
import "../styles/App.css";
import "../styles/user.css";

interface Teorija {
    id: number;
    pavadinimas: string;
    dalykas: string;
}

interface Testas {
    id: number;
    pavadinimas: string;
    dalykas: string;
}

function StudentMain() {
    const { naudotojas, kraunama } = useNaudotojas();

    const [naujausiaTeorija, setNaujausiaTeorija] = useState<Teorija | null>(null);
    const [teorijaKraunama, setTeorijaKraunama] = useState(true);

    const [naujausiasTestas, setNaujausiasTestas] = useState<Testas | null>(null);
    const [testasKraunamas, setTestasKraunamas] = useState(true);

    useEffect(() => {
        const gautiNaujausiaTeorija = async () => {
            try {
                const response = await fetch("/api/theories", {
                    method: "GET",
                    credentials: "include",
                });

                if (!response.ok) {
                    throw new Error("Nepavyko gauti teorinės medžiagos");
                }

                const data: Teorija[] = await response.json();

                if (data.length > 0) {
                    const surikiuotosTeorijos = [...data].sort(
                        (a, b) => b.id - a.id
                    );

                    setNaujausiaTeorija(surikiuotosTeorijos[0]);
                }
            } catch (error) {
                console.error("Klaida gaunant naujausią teoriją:", error);
            } finally {
                setTeorijaKraunama(false);
            }
        };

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

        gautiNaujausiaTeorija();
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
                                <h2>Rekomenduojama teorinė medžiaga</h2>

                                {teorijaKraunama ? (
                                    <p>Įkeliama teorinė medžiaga...</p>
                                ) : naujausiaTeorija ? (
                                    <>
                                        <h3>{naujausiaTeorija.pavadinimas}</h3>

                                        <p>
                                            Dalykas: {naujausiaTeorija.dalykas}
                                        </p>

                                        <Link to={`/theory/${naujausiaTeorija.id}`}>
                                            Peržiūrėti teoriją →
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        <h3>Teorinės medžiagos nėra</h3>
                                        <p>
                                            Šiuo metu dar nėra sukurtos teorinės medžiagos.
                                        </p>
                                    </>
                                )}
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

                                        <Link to={`/test/${naujausiasTestas.id}`}>
                                            Atlikti testą →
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
