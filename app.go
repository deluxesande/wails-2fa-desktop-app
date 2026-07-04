package main

import (
	"context"
)

// App struct
type App struct {
	ctx     context.Context
	storage *Storage
}

type AccountWithCode struct {
	Account
	Code          string `json:"code"`
	TimeRemaining int    `json:"time_remaining"`
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	a.storage = &Storage{
		Filepath: "./accounts.json",
	}
}

func (a *App) AddAccount(issuer string, email string, secret string) (string, error) {
	newAccount := Account{
		Issuer: issuer,
		Email:  email,
		Secret: secret,
	}

	// Add a checker if the account already exists
	accounts, err := a.storage.GetAccounts()
	if err != nil {
		return err.Error(), err
	}

	for _, acc := range accounts {
		if acc.Secret == newAccount.Secret {
			return "Found a duplicate Account.", nil
		}
	}

	a.storage.AddAccount(newAccount)
	return "", nil
}

func (a *App) GetAccounts() ([]AccountWithCode, error) {
	accounts, err := a.storage.GetAccounts()
	if err != nil {
		return []AccountWithCode{}, err
	}

	res := make([]AccountWithCode, 0, len(accounts))
	for _, acc := range accounts {
		code, timeRemaining, err := GenerateTotp(acc.Secret)
		if err != nil {
			code = "000000"
			timeRemaining = 30
		}

		res = append(res, AccountWithCode{
			Account:       acc,
			Code:          code,
			TimeRemaining: timeRemaining,
		})
	}

	return res, nil
}

func (a *App) DeleteAccount(id string) error {
	return a.storage.DeleteAccount(id)
}
