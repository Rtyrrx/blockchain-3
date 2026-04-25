// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {PriceFeedConsumer} from "./PriceFeedConsumer.sol";

contract PriceDependentVault is PriceFeedConsumer, ReentrancyGuard {
    uint256 public immutable withdrawalThresholdUsd;
    mapping(address => uint256) public balances;

    event Deposited(address indexed account, uint256 ethAmount, uint256 usdValue);
    event Withdrawn(address indexed account, uint256 ethAmount, uint256 ethPrice);

    constructor(
        address priceFeedAddress,
        uint256 maxStalenessSeconds,
        uint256 withdrawalThresholdUsd_
    ) PriceFeedConsumer(priceFeedAddress, maxStalenessSeconds) {
        withdrawalThresholdUsd = withdrawalThresholdUsd_;
    }

    function deposit() external payable nonReentrant {
        require(msg.value > 0, "deposit=0");
        balances[msg.sender] += msg.value;

        emit Deposited(msg.sender, msg.value, quoteUsdValue(msg.value));
    }

    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0, "withdraw=0");
        require(balances[msg.sender] >= amount, "insufficient balance");

        uint256 ethPrice = getLatestPrice18();
        require(ethPrice >= withdrawalThresholdUsd, "price below threshold");

        balances[msg.sender] -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "ETH transfer failed");

        emit Withdrawn(msg.sender, amount, ethPrice);
    }

    function quoteUsdValue(uint256 ethAmount) public view returns (uint256) {
        return (ethAmount * getLatestPrice18()) / 1e18;
    }
}
