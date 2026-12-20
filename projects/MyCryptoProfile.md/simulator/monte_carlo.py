import numpy as np

def run_simulation(num_years, num_trials, portfolio, life_event_manager=None, tax_calculator=None):
    """
    Run a Monte Carlo simulation.

    Args:
        num_years (int): Number of years to simulate.
        num_trials (int): Number of trials/paths to simulate.
        portfolio: Portfolio object with reset(), balance, expected_return, volatility, apply_return(), add_cash_flow().
        life_event_manager: Object with reset() and trigger_events(year) -> list of events with financial_impact.
        tax_calculator: Object with calculate_taxes(income) -> float.

    Returns:
        np.ndarray: Array of shape (num_trials, num_years + 1) containing portfolio balances.
    """
    results = np.zeros((num_trials, num_years + 1))

    for trial in range(num_trials):
        portfolio.reset()
        if life_event_manager:
            life_event_manager.reset()

        results[trial, 0] = portfolio.balance

        for year in range(1, num_years + 1):
            # Base cash flow (e.g. planned contribution or withdrawal)
            cash_flow = getattr(portfolio, 'annual_contribution', 0)

            # Check for random life events this year
            if life_event_manager:
                events = life_event_manager.trigger_events(year)
                for event in events:
                    cash_flow += getattr(event, 'financial_impact', 0)

            # Generate random return for the year
            market_return = np.random.normal(portfolio.expected_return, portfolio.volatility)

            # Calculate taxable income (e.g. realized gains or income from portfolio)
            # For simplicity, we can assume a portion of the return is taxable, or just rely on withdrawal.
            # We'll just pass the portfolio state to tax_calculator if present
            tax = 0
            if tax_calculator:
                taxable_income = getattr(portfolio, 'taxable_income', 0)
                # If there are positive cashflows or something else
                tax = tax_calculator.calculate_taxes(taxable_income)

            # Apply return
            portfolio.apply_return(market_return)

            # Apply net cash flow
            net_cash_flow = cash_flow - tax
            portfolio.add_cash_flow(net_cash_flow)

            results[trial, year] = max(0, portfolio.balance)

    return results
