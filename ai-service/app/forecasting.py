from pathlib import Path
import math
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "historical_sales_demo.csv"


def _build_features(dates: pd.Series, start_period: pd.Period) -> np.ndarray:
    periods = dates.dt.to_period("M")
    t = (periods - start_period).apply(lambda x: x.n).to_numpy(dtype=float)
    months = dates.dt.month.to_numpy(dtype=float)
    sin_m = np.sin(2 * math.pi * months / 12.0)
    cos_m = np.cos(2 * math.pi * months / 12.0)
    return np.column_stack([t, sin_m, cos_m])


def generate_demand_forecast(months_ahead: int = 3) -> dict:
    """
    Trains a Scikit-learn Ridge Regression model with linear time trend
    and cyclic monthly seasonality features on historical_sales_demo.csv.
    """
    months_ahead = max(1, min(int(months_ahead), 6))
    df = pd.read_csv(DATA_PATH)
    df["date"] = pd.to_datetime(df["month"] + "-01")
    df = df.sort_values(["product_code", "date"]).reset_index(drop=True)

    start_period = df["date"].min().to_period("M")
    last_date = df["date"].max()

    future_dates = pd.date_range(
        start=last_date + pd.offsets.MonthBegin(1),
        periods=months_ahead,
        freq="MS",
    )
    future_df = pd.DataFrame({"date": future_dates})
    X_future = _build_features(future_df["date"], start_period)

    product_forecasts = []
    combined_monthly = {}

    for (code, name, unit_price), grp in df.groupby(["product_code", "product_name", "unit_price"]):
        grp = grp.sort_values("date")
        X = _build_features(grp["date"], start_period)
        y = grp["units_sold"].to_numpy(dtype=float)

        model = Ridge(alpha=1.0)
        model.fit(X, y)
        y_fit = model.predict(X)
        y_pred = np.maximum(0, np.round(model.predict(X_future))).astype(int)

        r2 = float(r2_score(y, y_fit))
        mae = float(mean_absolute_error(y, y_fit))

        history_points = [
            {
                "month": row["month"],
                "actualUnits": int(row["units_sold"]),
                "predictedUnits": None,
                "revenue": int(row["revenue_inr"]),
            }
            for _, row in grp.iterrows()
        ]

        future_points = []
        for idx, dt in enumerate(future_dates):
            m_str = dt.strftime("%Y-%m")
            pred_units = int(y_pred[idx])
            future_points.append(
                {
                    "month": m_str,
                    "actualUnits": None,
                    "predictedUnits": pred_units,
                    "predictedRevenue": int(pred_units * unit_price),
                }
            )

            if m_str not in combined_monthly:
                combined_monthly[m_str] = {
                    "month": m_str,
                    "type": "forecast",
                    "totalUnits": 0,
                    "totalRevenue": 0,
                }
            combined_monthly[m_str]["totalUnits"] += pred_units
            combined_monthly[m_str]["totalRevenue"] += int(pred_units * unit_price)

        for _, row in grp.iterrows():
            m_str = row["month"]
            if m_str not in combined_monthly:
                combined_monthly[m_str] = {
                    "month": m_str,
                    "type": "historical",
                    "totalUnits": 0,
                    "totalRevenue": 0,
                }
            combined_monthly[m_str]["totalUnits"] += int(row["units_sold"])
            combined_monthly[m_str]["totalRevenue"] += int(row["revenue_inr"])

        last_actual = int(grp.iloc[-1]["units_sold"])
        next_pred = int(y_pred[0])
        growth_pct = round(((next_pred - last_actual) / max(1, last_actual)) * 100, 1)

        product_forecasts.append(
            {
                "productCode": code,
                "productName": name,
                "unitPrice": int(unit_price),
                "lastMonthActual": last_actual,
                "nextMonthPredicted": next_pred,
                "totalPredictedHorizon": int(sum(y_pred)),
                "growthPct": growth_pct,
                "modelMetrics": {
                    "algorithm": "Scikit-learn Ridge Regression (Trend + Fourier Seasonality)",
                    "r2Score": round(r2, 3),
                    "maeUnits": round(mae, 2),
                },
                "series": history_points + future_points,
                "futureOnly": future_points,
            }
        )

    trend_chart = sorted(combined_monthly.values(), key=lambda x: x["month"])

    return {
        "isDemoDataset": True,
        "datasetName": "historical_sales_demo.csv",
        "modelInfo": {
            "library": "scikit-learn 1.3.1 + pandas 2.1.1",
            "modelType": "Ridge Regression with linear trend & cyclic sin/cos monthly seasonality",
            "trainingMonths": int(df["month"].nunique()),
            "forecastHorizonMonths": months_ahead,
        },
        "trendChart": trend_chart,
        "products": sorted(product_forecasts, key=lambda x: x["productCode"]),
    }
