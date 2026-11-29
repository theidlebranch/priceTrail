# A failed sign-in write fails the sign-in

A successful OAuth callback is not enough on its own; if the `Account` sign-in write fails, the sign-in fails too. We choose fail-closed behavior because allowing sign-in after write failure reduces user friction, but it silently breaks account audit completeness and reviewer accountability.
