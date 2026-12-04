import { useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

import "../styles/App.css";
import "../styles/scan.css";

function ScanQR() {
    const navigate = useNavigate();
    const sustabdymasRef = useRef<Promise<void>>(Promise.resolve());

    useEffect(() => {
        let atšaukta = false;
        let nuskenuota = false;
        let rodytasPranesimas = false;

        const scanner = new Html5Qrcode("qr-reader");

        const startas = sustabdymasRef.current
            .then(async () => {
                if (atšaukta) return false;

                await scanner.start(
                    { facingMode: "environment" },
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    (decodedText) => {
                        if (nuskenuota || atšaukta) return;

                        try {
                            const url = new URL(decodedText);

                            if (
                                url.origin !== window.location.origin ||
                                !/^\/teacher-profile\/\d+$/.test(url.pathname)
                            ) {
                                if (!rodytasPranesimas) {
                                    rodytasPranesimas = true;
                                    alert("Netinkamas QR kodas.");
                                    setTimeout(() => (rodytasPranesimas = false), 2000);
                                }
                                return;
                            }

                            nuskenuota = true;
                            navigate(url.pathname);
                        } catch {
                            if (!rodytasPranesimas) {
                                rodytasPranesimas = true;
                                alert("Nepavyko nuskaityti QR kodo.");
                                setTimeout(() => (rodytasPranesimas = false), 2000);
                            }
                        }
                    },
                    () => {}
                );

                return true;
            })
            .catch((err) => {
                console.error(err);
                return false;
            });

        return () => {
            atšaukta = true;

            sustabdymasRef.current = startas
                .then(async (pasileido) => {
                    if (pasileido) {
                        await scanner.stop();
                    }
                })
                .catch(console.error);
        };
    }, [navigate]);

    return (
        <>
            <header className="header">
                <Link to="/" className="logo">
                    Šaltinis<span>.</span>
                </Link>
            </header>
            <main className="scan-page">
                <Link to="/profile" className="back-button">
                    ← Atgal
                </Link>

                <div className="scan-container">
                    <h1>Skenuoti QR kodą</h1>

                    <p>
                        Nukreipkite telefono kamerą į mokytojo QR kodą,
                        kad atidarytumėte jo profilį.
                    </p>

                    <div id="qr-reader"></div>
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

export default ScanQR;