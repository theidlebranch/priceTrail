# Webhook URLs are sealed before storing

Personal `Follow alert` webhook URLs are validated and sealed before database write, and only the sealed form is stored. We choose sealed-at-rest storage because plaintext URLs are easier to debug, but they are secret-bearing and too risky to keep readable in storage or logs.
