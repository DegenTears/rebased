import numpy as np
from simulator.monte_carlo import run_simulation
from simulator.portfolio import Portfolio
from simulator.risk import RiskProfile
from simulator.taxes import TaxCalculator
from simulator.events import LifeEventManager, MedicalEmergency, JobLoss, Inheritance

def main():
    print("Initializing Financial Monte Carlo Simulator...")

    # 1. Define Risk Profile and Portfolio
    # Aggressive risk profile (8/10)
    risk_profile = RiskProfile(tolerance_score=8)
    # Start with 100k, contribute 10k annually
    portfolio = Portfolio(initial_balance=100_000, risk_profile=risk_profile, annual_contribution=10_000)

    print(f"Portfolio Expected Return: {portfolio.expected_return:.2%}")
    print(f"Portfolio Volatility: {portfolio.volatility:.2%}")

    # 2. Define Life Events
    events = [
        MedicalEmergency(cost=50_000, probability=0.05),
        JobLoss(lost_income=50_000, probability=0.05),
        Inheritance(amount=100_000, probability=0.02)
    ]
    event_manager = LifeEventManager(events)

    # 3. Define Tax Calculator
    tax_calculator = TaxCalculator()

    # 4. Run Simulation
    num_years = 30
    num_trials = 1000

    print(f"\nRunning simulation for {num_years} years with {num_trials} trials...")

    results = run_simulation(
        num_years=num_years,
        num_trials=num_trials,
        portfolio=portfolio,
        life_event_manager=event_manager,
        tax_calculator=tax_calculator
    )

    # 5. Analyze Results
    final_balances = results[:, -1]

    median_balance = np.median(final_balances)
    percentile_5 = np.percentile(final_balances, 5)
    percentile_95 = np.percentile(final_balances, 95)

    print("\n--- Simulation Results ---")
    print(f"Median Final Balance:   ${median_balance:,.2f}")
    print(f"5th Percentile (Poor):  ${percentile_5:,.2f}")
    print(f"95th Percentile (Good): ${percentile_95:,.2f}")

if __name__ == "__main__":
    main()
